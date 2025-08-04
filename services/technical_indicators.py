"""
技术指标计算模块
包含各种技术指标的计算函数
"""

import pandas as pd
import talib

def calculate_technical_indicators(df):
    """计算技术指标"""
    try:
        # 移动平均线
        df['MA5'] = talib.SMA(df['Close'], timeperiod=5)
        df['MA10'] = talib.SMA(df['Close'], timeperiod=10)
        df['MA20'] = talib.SMA(df['Close'], timeperiod=20)
        df['MA50'] = talib.SMA(df['Close'], timeperiod=50)
        
        # MACD
        df['MACD'], df['MACD_Signal'], df['MACD_Hist'] = talib.MACD(df['Close'])
        
        # RSI
        df['RSI'] = talib.RSI(df['Close'], timeperiod=14)
        
        # 布林带
        df['BB_Upper'], df['BB_Middle'], df['BB_Lower'] = talib.BBANDS(df['Close'])
        
        # 成交量移动平均
        df['Volume_MA20'] = talib.SMA(df['Volume'], timeperiod=20)
        
        # 动量指标
        df['MOM'] = talib.MOM(df['Close'], timeperiod=10)
        
        # 变化率
        df['ROC'] = talib.ROC(df['Close'], timeperiod=10)
        
        # OBV（能量潮）
        df['OBV'] = talib.OBV(df['Close'], df['Volume'])
        
        # ADX（趋势强度）
        df['ADX'] = talib.ADX(df['High'], df['Low'], df['Close'], timeperiod=14)
        
        # KDJ
        df['STOCH_K'], df['STOCH_D'] = talib.STOCH(df['High'], df['Low'], df['Close'])
        
        # 威廉指标
        df['WILLR'] = talib.WILLR(df['High'], df['Low'], df['Close'], timeperiod=14)
        
        # CCI
        df['CCI'] = talib.CCI(df['High'], df['Low'], df['Close'], timeperiod=14)
        
        # ATR（真实波幅）
        df['ATR'] = talib.ATR(df['High'], df['Low'], df['Close'], timeperiod=14)
        
        # HT_DCPERIOD, HT_DCPHASE, HT_TRENDMODE
        df['HT_DCPERIOD'] = talib.HT_DCPERIOD(df['Close'])
        df['HT_DCPHASE'] = talib.HT_DCPHASE(df['Close'])
        df['HT_TRENDMODE'] = talib.HT_TRENDMODE(df['Close'])
        
        # 计算日收益率
        df['Daily_Return'] = df['Close'].pct_change() * 100
        
        return df
    except Exception as e:
        print(f"计算技术指标失败: {e}")
        return df

def analyze_trend_signals(df):
    """分析趋势信号"""
    signals = {}
    
    # 获取最新数据
    latest = df.iloc[-1]
    prev = df.iloc[-2] if len(df) > 1 else latest
    
    # 1. 移动平均线趋势
    signals['MA趋势'] = '看涨' if latest['Close'] > latest['MA20'] else '看跌'
    signals['MA5vsMA20'] = '看涨' if latest['MA5'] > latest['MA20'] else '看跌'
    signals['MA20vsMA50'] = '看涨' if latest['MA20'] > latest['MA50'] else '看跌'
    
    # 2. MACD信号
    if latest['MACD'] > latest['MACD_Signal']:
        signals['MACD'] = '看涨'
    elif latest['MACD'] < latest['MACD_Signal']:
        signals['MACD'] = '看跌'
    else:
        signals['MACD'] = '中性'
    
    # 3. RSI信号
    if latest['RSI'] > 70:
        signals['RSI'] = '超买'
    elif latest['RSI'] < 30:
        signals['RSI'] = '超卖'
    else:
        signals['RSI'] = '中性'
    
    # 4. 布林带信号
    if latest['Close'] > latest['BB_Upper']:
        signals['布林带'] = '超买'
    elif latest['Close'] < latest['BB_Lower']:
        signals['布林带'] = '超卖'
    else:
        signals['布林带'] = '正常'
    
    # 5. 成交量信号
    if latest['Volume'] > latest['Volume_MA20'] * 1.5:
        signals['成交量'] = '放量'
    elif latest['Volume'] < latest['Volume_MA20'] * 0.5:
        signals['成交量'] = '缩量'
    else:
        signals['成交量'] = '正常'
    
    # 6. 价格动量
    if latest['MOM'] > 0:
        signals['动量'] = '看涨'
    else:
        signals['动量'] = '看跌'
    
    # 7. 价格变化率
    if latest['ROC'] > 0:
        signals['变化率'] = '看涨'
    else:
        signals['变化率'] = '看跌'
    
    # 8. OBV（能量潮）分析
    if len(df) >= 2:
        obv_trend = '看涨' if latest['OBV'] > prev['OBV'] else '看跌'
        price_trend = '看涨' if latest['Close'] > prev['Close'] else '看跌'
        
        if obv_trend == price_trend:
            signals['OBV能量'] = f'共振{obv_trend}'
        else:
            signals['OBV能量'] = f'背离{obv_trend}'
    else:
        signals['OBV能量'] = '数据不足'
    
    # 9. ADX（趋势强度）分析
    if 'ADX' not in df.columns:
        # 计算ADX
        high_prices = df['High'].values
        low_prices = df['Low'].values
        close_prices = df['Close'].values
        df['ADX'] = talib.ADX(high_prices, low_prices, close_prices, timeperiod=14)
        latest = df.iloc[-1]  # 重新获取最新数据
    
    if latest['ADX'] > 25:
        signals['ADX趋势强度'] = '强趋势'
    elif latest['ADX'] > 20:
        signals['ADX趋势强度'] = '中等趋势'
    else:
        signals['ADX趋势强度'] = '弱趋势'
    
    # 10. KDJ分析
    if 'STOCH_K' in df.columns and 'STOCH_D' in df.columns:
        k_value = latest['STOCH_K']
        d_value = latest['STOCH_D']
        
        # 计算J值
        j_value = 3 * k_value - 2 * d_value
        
        if k_value > 80 and d_value > 80:
            signals['KDJ'] = '超买'
        elif k_value < 20 and d_value < 20:
            signals['KDJ'] = '超卖'
        elif k_value > d_value:
            signals['KDJ'] = '看涨'
        else:
            signals['KDJ'] = '看跌'
    
    # 11. ROC拐点分析
    if len(df) >= 3:
        roc_current = latest['ROC']
        roc_prev = prev['ROC']
        roc_prev2 = df.iloc[-3]['ROC']
        
        if roc_current > roc_prev > roc_prev2:
            signals['ROC拐点'] = '加速'
        elif roc_current < roc_prev < roc_prev2:
            signals['ROC拐点'] = '减速'
        else:
            signals['ROC拐点'] = '震荡'
    else:
        signals['ROC拐点'] = '数据不足'
    
    # 12. 威廉指标分析
    if 'WILLR' in df.columns:
        willr_value = latest['WILLR']
        if willr_value < -80:
            signals['威廉指标'] = '超卖'
        elif willr_value > -20:
            signals['威廉指标'] = '超买'
        else:
            signals['威廉指标'] = '正常'
    
    # 13. CCI分析
    if 'CCI' in df.columns:
        cci_value = latest['CCI']
        if cci_value > 100:
            signals['CCI'] = '超买'
        elif cci_value < -100:
            signals['CCI'] = '超卖'
        else:
            signals['CCI'] = '正常'
    
    # HT_DCPERIOD
    if 'HT_DCPERIOD' in df.columns:
        signals['HT_DCPERIOD'] = f"主导周期: {latest['HT_DCPERIOD']:.2f}" if not pd.isna(latest['HT_DCPERIOD']) else '无数据'
    # HT_DCPHASE
    if 'HT_DCPHASE' in df.columns:
        signals['HT_DCPHASE'] = f"主导相位: {latest['HT_DCPHASE']:.2f}" if not pd.isna(latest['HT_DCPHASE']) else '无数据'
    # HT_TRENDMODE
    if 'HT_TRENDMODE' in df.columns:
        if latest['HT_TRENDMODE'] == 1:
            signals['HT_TRENDMODE'] = '趋势模式'
        elif latest['HT_TRENDMODE'] == 0:
            signals['HT_TRENDMODE'] = '无趋势'
        else:
            signals['HT_TRENDMODE'] = '无数据'
    
    return signals 