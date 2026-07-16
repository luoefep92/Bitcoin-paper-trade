import React, { useState, useEffect, useRef, useCallback } from 'react';
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, CartesianGrid, Tooltip, Area, AreaChart } from 'recharts';
import { Activity, TrendingUp, TrendingDown, Target, DollarSign, Clock } from 'lucide-react';

const BitcoinDashboard = () => {
  // State management
  const [currentPrice, setCurrentPrice] = useState(null);
  const [priceHistory, setPriceHistory] = useState([]);
  const [indicators, setIndicators] = useState(null);
  const [signal, setSignal] = useState('NEUTRAL');
  const [trades, setTrades] = useState([]);
  const [currentPosition, setCurrentPosition] = useState(null);
  const [connectionStatus, setConnectionStatus] = useState('connecting');
  const [lastUpdate, setLastUpdate] = useState(null);
  
  // Refs
  const candles = useRef([]);
  const wsRef = useRef(null);
  const updateTimerRef = useRef(null);

  // Utility functions
  const calculateEMA = useCallback((prices, period) => {
    if (prices.length < period) return prices[prices.length - 1] || 0;
    
    let ema = prices.slice(0, period).reduce((a, b) => a + b) / period;
    const multiplier = 2 / (period + 1);
    
    for (let i = period; i < prices.length; i++) {
      ema = prices[i] * multiplier + ema * (1 - multiplier);
    }
    
    return ema;
  }, []);

  const calculateRSI = useCallback((prices, period = 14) => {
    if (prices.length < period + 1) return 50;
    
    const deltas = prices.slice(1).map((p, i) => p - prices[i]);
    const gains = deltas.map(d => d > 0 ? d : 0);
    const losses = deltas.map(d => d < 0 ? -d : 0);
    
    const avgGain = gains.slice(-period).reduce((a, b) => a + b) / period;
    const avgLoss = losses.slice(-period).reduce((a, b) => a + b) / period;
    
    if (avgLoss === 0) return avgGain > 0 ? 100 : 50;
    
    const rs = avgGain / avgLoss;
    return 100 - (100 / (1 + rs));
  }, []);

  const calculateMACD = useCallback((prices) => {
    if (prices.length < 26) return { line: 0, signal: 0, hist: 0 };
    
    const ema12 = calculateEMA(prices, 12);
    const ema26 = calculateEMA(prices, 26);
    
    const macdLine = ema12 - ema26;
    const macdSignal = macdLine; // Simplified
    const macdHist = macdLine - macdSignal;
    
    return { line: macdLine, signal: macdSignal, hist: macdHist };
  }, [calculateEMA]);

  const calculateIndicators = useCallback((klines) => {
    if (!klines || klines.length < 50) return null;
    
    const closes = klines.map(k => parseFloat(k[4]));
    const volumes = klines.map(k => parseFloat(k[7]));
    
    const ema20 = calculateEMA(closes, 20);
    const ema50 = calculateEMA(closes, 50);
    const rsi14 = calculateRSI(closes, 14);
    const macd = calculateMACD(closes);
    
    const avgVolume = volumes.reduce((a, b) => a + b) / volumes.length;
    const currentVolume = volumes[volumes.length - 1];
    
    let volumeStatus = 'normal';
    if (currentVolume > avgVolume * 1.2) volumeStatus = 'above average';
    else if (currentVolume < avgVolume * 0.8) volumeStatus = 'weak';
    
    return {
      ema20,
      ema50,
      rsi14,
      macdLine: macd.line,
      macdSignal: macd.signal,
      macdHist: macd.hist,
      volume: currentVolume,
      avgVolume,
      volumeStatus
    };
  }, [calculateEMA, calculateRSI, calculateMACD]);

  const generateSignal = useCallback((ind) => {
    if (!ind) return 'NEUTRAL';
    
    let bullishScore = 0;
    
    if (ind.ema20 > ind.ema50) bullishScore += 1;
    if (ind.rsi14 > 50 && ind.rsi14 <= 70) bullishScore += 1;
    if (ind.macdHist > 0) bullishScore += 1;
    
    if (bullishScore >= 2) return 'BULLISH';
    if (ind.ema20 < ind.ema50 && ind.rsi14 < 50 && ind.macdHist < 0) return 'BEARISH';
    
    return 'NEUTRAL';
  }, []);

  // Load historical data on mount
  useEffect(() => {
    const loadHistoricalData = async () => {
      try {
        const response = await fetch(
          'https://api.binance.com/api/v3/klines?symbol=BTCUSDT&interval=1h&limit=100'
        );
        const klines = await response.json();
        candles.current = klines;
        
        const closes = klines.map(k => parseFloat(k[4]));
        const ind = calculateIndicators(klines);
        if (ind) {
          setIndicators(ind);
          const sig = generateSignal(ind);
          setSignal(sig);
          setCurrentPrice(closes[closes.length - 1]);
          
          // Convert to chart format
          const chartData = klines.map((k, idx) => ({
            time: idx,
            price: parseFloat(k[4]),
            open: parseFloat(k[1]),
            high: parseFloat(k[2]),
            low: parseFloat(k[3])
          }));
          setPriceHistory(chartData);
        }
        
        setConnectionStatus('connected');
      } catch (err) {
        console.error('Error loading historical data:', err);
        setConnectionStatus('error');
      }
    };
    
    loadHistoricalData();
  }, [calculateIndicators, generateSignal]);

  // WebSocket subscription
  useEffect(() => {
    const connectWebSocket = () => {
      try {
        wsRef.current = new WebSocket('wss://stream.binance.com:9443/ws/btcusdt@kline_1h');
        
        wsRef.current.onopen = () => {
          setConnectionStatus('connected');
        };
        
        wsRef.current.onmessage = (event) => {
          try {
            const data = JSON.parse(event.data);
            if (data.k && data.k.x) { // K-line closed
              const newKline = [
                data.k.t,
                data.k.o,
                data.k.h,
                data.k.l,
                data.k.c,
                data.k.v,
                data.k.T,
                data.k.q,
                data.k.n,
                data.k.V,
                data.k.Q,
                '0'
              ];
              
              candles.current = [...candles.current.slice(-99), newKline];
              
              const closes = candles.current.map(k => parseFloat(k[4]));
              setCurrentPrice(parseFloat(data.k.c));
              
              const ind = calculateIndicators(candles.current);
              if (ind) {
                setIndicators(ind);
                const newSignal = generateSignal(ind);
                setSignal(newSignal);
                
                // Handle trading logic
                if (!currentPosition && newSignal === 'BULLISH') {
                  const newTrade = {
                    id: Date.now(),
                    timestamp: new Date().toISOString(),
                    side: 'BUY',
                    entryPrice: parseFloat(data.k.c),
                    stopLoss: parseFloat(data.k.c) * 0.98,
                    takeProfit: parseFloat(data.k.c) * 1.04,
                    status: 'open'
                  };
                  setCurrentPosition(newTrade);
                  setTrades(prev => [...prev, newTrade]);
                } else if (!currentPosition && newSignal === 'BEARISH') {
                  const newTrade = {
                    id: Date.now(),
                    timestamp: new Date().toISOString(),
                    side: 'SELL',
                    entryPrice: parseFloat(data.k.c),
                    stopLoss: parseFloat(data.k.c) * 1.02,
                    takeProfit: parseFloat(data.k.c) * 0.96,
                    status: 'open'
                  };
                  setCurrentPosition(newTrade);
                  setTrades(prev => [...prev, newTrade]);
                }
              }
              
              // Update chart
              const chartData = candles.current.map((k, idx) => ({
                time: idx,
                price: parseFloat(k[4]),
                open: parseFloat(k[1]),
                high: parseFloat(k[2]),
                low: parseFloat(k[3])
              }));
              setPriceHistory(chartData);
              setLastUpdate(new Date());
            }
          } catch (err) {
            console.error('Error processing WebSocket message:', err);
          }
        };
        
        wsRef.current.onerror = () => {
          setConnectionStatus('error');
        };
        
        wsRef.current.onclose = () => {
          setConnectionStatus('disconnected');
          // Reconnect after 5 seconds
          setTimeout(connectWebSocket, 5000);
        };
      } catch (err) {
        console.error('WebSocket connection error:', err);
        setConnectionStatus('error');
      }
    };
    
    connectWebSocket();
    
    return () => {
      if (wsRef.current) {
        wsRef.current.close();
      }
    };
  }, [calculateIndicators, generateSignal, currentPosition]);

  // Check exit conditions
  useEffect(() => {
    if (currentPosition && currentPrice) {
      let exitReason = null;
      
      if (currentPosition.side === 'BUY') {
        if (currentPrice <= currentPosition.stopLoss) {
          exitReason = 'STOP_LOSS';
        } else if (currentPrice >= currentPosition.takeProfit) {
          exitReason = 'TAKE_PROFIT';
        }
      } else {
        if (currentPrice >= currentPosition.stopLoss) {
          exitReason = 'STOP_LOSS';
        } else if (currentPrice <= currentPosition.takeProfit) {
          exitReason = 'TAKE_PROFIT';
        }
      }
      
      if (exitReason) {
        const closedTrade = {
          ...currentPosition,
          exitPrice: currentPrice,
          exitTime: new Date().toISOString(),
          exitReason,
          status: 'closed',
          pnl: currentPosition.side === 'BUY' 
            ? ((currentPrice - currentPosition.entryPrice) / currentPosition.entryPrice) * 100
            : ((currentPosition.entryPrice - currentPrice) / currentPosition.entryPrice) * 100
        };
        
        setTrades(prev => prev.map(t => t.id === currentPosition.id ? closedTrade : t));
        setCurrentPosition(null);
      }
    }
  }, [currentPrice, currentPosition]);

  // Format utilities
  const formatPrice = (price) => {
    if (!price) return '—';
    return price.toFixed(2);
  };

  const formatPercent = (value) => {
    if (!value) return '—';
    return value > 0 ? `+${value.toFixed(2)}%` : `${value.toFixed(2)}%`;
  };

  const getSignalColor = (sig) => {
    switch(sig) {
      case 'BULLISH': return 'text-emerald-400';
      case 'BEARISH': return 'text-red-400';
      default: return 'text-blue-400';
    }
  };

  const getSignalBg = (sig) => {
    switch(sig) {
      case 'BULLISH': return 'bg-emerald-900/30 border-emerald-600/50';
      case 'BEARISH': return 'bg-red-900/30 border-red-600/50';
      default: return 'bg-blue-900/30 border-blue-600/50';
    }
  };

  // Render
  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-950 via-slate-900 to-slate-800 text-slate-100 font-sans overflow-hidden">
      {/* Header */}
      <div className="border-b border-slate-700/50 bg-slate-900/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></div>
              <h1 className="text-lg sm:text-xl font-bold tracking-tight">Bitcoin Paper Trading</h1>
            </div>
            <div className="text-xs sm:text-sm text-slate-400">
              {connectionStatus === 'connected' && '🟢 Live'}
              {connectionStatus === 'connecting' && '🟡 Connecting'}
              {connectionStatus === 'error' && '🔴 Error'}
            </div>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4 sm:py-6 space-y-4 sm:space-y-6">
        
        {/* Hero Section: Price & Signal */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {/* Current Price */}
          <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 sm:p-6 backdrop-blur-sm">
            <div className="text-slate-400 text-xs sm:text-sm mb-2">Current Price</div>
            <div className="text-3xl sm:text-5xl font-bold text-slate-100 tracking-tight">
              ${formatPrice(currentPrice)}
            </div>
            <div className="text-slate-500 text-xs sm:text-sm mt-2">
              BTCUSDT • 1H Timeframe
            </div>
          </div>

          {/* Signal Badge */}
          <div className={`${getSignalBg(signal)} border rounded-lg p-4 sm:p-6 backdrop-blur-sm flex flex-col justify-center`}>
            <div className="text-slate-400 text-xs sm:text-sm mb-2">Market Signal</div>
            <div className={`text-3xl sm:text-5xl font-bold ${getSignalColor(signal)} tracking-tight`}>
              {signal}
            </div>
            <div className="text-slate-400 text-xs sm:text-sm mt-2 flex items-center gap-2">
              <Activity className="w-4 h-4" />
              {signal === 'BULLISH' && 'Strong uptrend detected'}
              {signal === 'BEARISH' && 'Strong downtrend detected'}
              {signal === 'NEUTRAL' && 'No clear direction'}
            </div>
          </div>
        </div>

        {/* Price Chart */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 sm:p-6 backdrop-blur-sm">
          <div className="text-slate-400 text-xs sm:text-sm mb-4">Price Action (Last 100 Hours)</div>
          <ResponsiveContainer width="100%" height={300}>
            <AreaChart data={priceHistory}>
              <defs>
                <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor="#10b981" stopOpacity={0.3}/>
                  <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                </linearGradient>
              </defs>
              <CartesianGrid strokeDasharray="3 3" stroke="rgba(100,116,139,0.1)" />
              <XAxis dataKey="time" stroke="rgba(100,116,139,0.5)" style={{fontSize: '12px'}} />
              <YAxis stroke="rgba(100,116,139,0.5)" style={{fontSize: '12px'}} domain="auto" />
              <Tooltip 
                contentStyle={{
                  backgroundColor: 'rgba(15,23,42,0.9)',
                  border: '1px solid rgba(100,116,139,0.5)',
                  borderRadius: '8px'
                }}
                formatter={(value) => `$${value.toFixed(2)}`}
              />
              <Area type="monotone" dataKey="price" stroke="#10b981" fillOpacity={1} fill="url(#colorPrice)" />
            </AreaChart>
          </ResponsiveContainer>
        </div>

        {/* Active Position */}
        {currentPosition && (
          <div className="bg-amber-900/20 border border-amber-600/50 rounded-lg p-4 sm:p-6 backdrop-blur-sm">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-sm sm:text-base font-semibold text-amber-300 flex items-center gap-2">
                <Target className="w-4 h-4" />
                Active Position
              </h2>
              <div className="text-xs px-2 py-1 bg-amber-600/30 rounded text-amber-300">
                {currentPosition.side}
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <div className="text-slate-400 text-xs mb-1">Entry Price</div>
                <div className="text-lg sm:text-xl font-bold">${formatPrice(currentPosition.entryPrice)}</div>
              </div>
              <div>
                <div className="text-slate-400 text-xs mb-1">Current Price</div>
                <div className="text-lg sm:text-xl font-bold">${formatPrice(currentPrice)}</div>
              </div>
              <div>
                <div className="text-slate-400 text-xs mb-1">Stop Loss</div>
                <div className="text-lg sm:text-xl font-bold text-red-400">${formatPrice(currentPosition.stopLoss)}</div>
              </div>
              <div>
                <div className="text-slate-400 text-xs mb-1">Take Profit</div>
                <div className="text-lg sm:text-xl font-bold text-emerald-400">${formatPrice(currentPosition.takeProfit)}</div>
              </div>
            </div>

            {currentPrice && (
              <div className="mt-4 pt-4 border-t border-amber-600/30">
                <div className="flex items-center justify-between">
                  <span className="text-slate-400 text-sm">Floating P&L</span>
                  <span className={`text-lg sm:text-xl font-bold ${
                    currentPosition.side === 'BUY'
                      ? currentPrice > currentPosition.entryPrice ? 'text-emerald-400' : 'text-red-400'
                      : currentPrice < currentPosition.entryPrice ? 'text-emerald-400' : 'text-red-400'
                  }`}>
                    {currentPosition.side === 'BUY'
                      ? formatPercent(((currentPrice - currentPosition.entryPrice) / currentPosition.entryPrice) * 100)
                      : formatPercent(((currentPosition.entryPrice - currentPrice) / currentPosition.entryPrice) * 100)
                    }
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Indicators */}
        {indicators && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm">
              <div className="text-slate-400 text-xs mb-2">EMA 20</div>
              <div className="text-lg sm:text-xl font-bold">${formatPrice(indicators.ema20)}</div>
            </div>
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm">
              <div className="text-slate-400 text-xs mb-2">EMA 50</div>
              <div className="text-lg sm:text-xl font-bold">${formatPrice(indicators.ema50)}</div>
            </div>
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm">
              <div className="text-slate-400 text-xs mb-2">RSI 14</div>
              <div className="text-lg sm:text-xl font-bold">{formatPrice(indicators.rsi14)}</div>
            </div>
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm">
              <div className="text-slate-400 text-xs mb-2">MACD Hist</div>
              <div className={`text-lg sm:text-xl font-bold ${indicators.macdHist > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                {indicators.macdHist.toFixed(6)}
              </div>
            </div>
          </div>
        )}

        {/* Trade History */}
        <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 sm:p-6 backdrop-blur-sm">
          <h2 className="text-sm sm:text-base font-semibold text-slate-100 mb-4 flex items-center gap-2">
            <Clock className="w-4 h-4" />
            Trade History
          </h2>

          <div className="space-y-2 max-h-64 overflow-y-auto">
            {trades.length === 0 ? (
              <div className="text-slate-500 text-sm py-8 text-center">
                No trades yet. Waiting for signals...
              </div>
            ) : (
              trades.slice().reverse().map((trade) => (
                <div key={trade.id} className="flex items-center justify-between text-xs sm:text-sm p-3 bg-slate-700/30 rounded border border-slate-700/50">
                  <div>
                    <div className="font-semibold text-slate-100 flex items-center gap-2">
                      <span className={`px-2 py-1 rounded text-xs font-bold ${
                        trade.side === 'BUY' ? 'bg-emerald-900/50 text-emerald-300' : 'bg-red-900/50 text-red-300'
                      }`}>
                        {trade.side}
                      </span>
                      @ ${formatPrice(trade.entryPrice)}
                    </div>
                    <div className="text-slate-500 mt-1">
                      {new Date(trade.timestamp).toLocaleTimeString()}
                    </div>
                  </div>
                  <div className="text-right">
                    {trade.status === 'open' ? (
                      <div className="text-blue-400 font-semibold">OPEN</div>
                    ) : (
                      <>
                        <div className={`font-semibold ${trade.pnl > 0 ? 'text-emerald-400' : 'text-red-400'}`}>
                          {formatPercent(trade.pnl)}
                        </div>
                        <div className="text-slate-500 text-xs mt-1">{trade.exitReason}</div>
                      </>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Statistics */}
        {trades.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 pb-6">
            <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm text-center">
              <div className="text-slate-400 text-xs mb-2">Total Trades</div>
              <div className="text-2xl font-bold text-slate-100">{trades.length}</div>
            </div>
            {trades.filter(t => t.status === 'closed').length > 0 && (
              <>
                <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm text-center">
                  <div className="text-slate-400 text-xs mb-2">Win Rate</div>
                  <div className="text-2xl font-bold text-emerald-400">
                    {((trades.filter(t => t.status === 'closed' && t.pnl > 0).length / trades.filter(t => t.status === 'closed').length) * 100).toFixed(1)}%
                  </div>
                </div>
                <div className="bg-slate-800/40 border border-slate-700/50 rounded-lg p-4 backdrop-blur-sm text-center">
                  <div className="text-slate-400 text-xs mb-2">Total P&L</div>
                  <div className={`text-2xl font-bold ${
                    trades.filter(t => t.status === 'closed').reduce((sum, t) => sum + t.pnl, 0) > 0
                      ? 'text-emerald-400'
                      : 'text-red-400'
                  }`}>
                    {formatPercent(trades.filter(t => t.status === 'closed').reduce((sum, t) => sum + t.pnl, 0))}
                  </div>
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default BitcoinDashboard;
