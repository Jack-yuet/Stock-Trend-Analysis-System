import yfinance as yf
import pandas as pd
from datetime import datetime
from utils.stock_utils import (
    calculate_technical_indicators, 
    calculate_kline_data, 
    format_large_number,
    safe_get
)

def get_stock_data(stock_code, period="1y"):
    """根据股票代码获取股票数据"""
    try:
        ticker = yf.Ticker(stock_code)
        
        # 获取历史数据
        hist_data = ticker.history(period=period)
        if hist_data.empty:
            print(f"股票代码 {stock_code} 没有历史数据")
            return None
            
        # 获取基本信息
        info = ticker.info
        if not info or 'longName' not in info:
            print(f"股票代码 {stock_code} 没有基本信息")
            return None
        
        # 获取机构持股信息
        try:
            institutional_holders = ticker.institutional_holders
        except Exception as e:
            print(f"获取持股信息失败: {e}")
            institutional_holders = None
        
        # 获取财务数据
        try:
            financial_data = get_financial_data(info)
        except Exception as e:
            print(f"获取财务数据失败: {e}")
            financial_data = []
        

        
        # 计算技术指标
        hist_data = calculate_technical_indicators(hist_data)
        
        return {
            'hist_data': hist_data,
            'info': info,
            'institutional_holders': institutional_holders,
            'financial_data': financial_data
        }
        
    except Exception as e:
        print(f"获取股票 {stock_code} 数据失败: {e}")
        return None

def get_financial_data(info):
    """从股票信息中提取财务数据"""
    financial_data = []
    
    # 市值相关
    if 'marketCap' in info and info['marketCap']:
        financial_data.append({
            'indicator': '市值',
            'value': format_large_number(info['marketCap']),
            'unit': '元'
        })
    
    # 营收相关
    if 'totalRevenue' in info and info['totalRevenue']:
        financial_data.append({
            'indicator': '总营收',
            'value': format_large_number(info['totalRevenue']),
            'unit': '元'
        })
    
    # 净利润
    if 'netIncomeToCommon' in info and info['netIncomeToCommon']:
        financial_data.append({
            'indicator': '净利润',
            'value': format_large_number(info['netIncomeToCommon']),
            'unit': '元'
        })
    
    # 每股收益
    if 'trailingEps' in info and info['trailingEps']:
        financial_data.append({
            'indicator': '每股收益(TTM)',
            'value': f"{info['trailingEps']:.2f}",
            'unit': '元'
        })
    
    # 市盈率
    if 'trailingPE' in info and info['trailingPE']:
        financial_data.append({
            'indicator': '市盈率(TTM)',
            'value': f"{info['trailingPE']:.2f}",
            'unit': ''
        })
    
    # 市净率
    if 'priceToBook' in info and info['priceToBook']:
        financial_data.append({
            'indicator': '市净率',
            'value': f"{info['priceToBook']:.2f}",
            'unit': ''
        })
    
    # 市销率
    if 'priceToSalesTrailing12Months' in info and info['priceToSalesTrailing12Months']:
        financial_data.append({
            'indicator': '市销率(TTM)',
            'value': f"{info['priceToSalesTrailing12Months']:.2f}",
            'unit': ''
        })
    
    # 股息率
    if 'dividendYield' in info and info['dividendYield']:
        financial_data.append({
            'indicator': '股息率',
            'value': f"{info['dividendYield'] * 100:.2f}",
            'unit': '%'
        })
    
    # ROE
    if 'returnOnEquity' in info and info['returnOnEquity']:
        financial_data.append({
            'indicator': 'ROE',
            'value': f"{info['returnOnEquity'] * 100:.2f}",
            'unit': '%'
        })
    
    # ROA
    if 'returnOnAssets' in info and info['returnOnAssets']:
        financial_data.append({
            'indicator': 'ROA',
            'value': f"{info['returnOnAssets'] * 100:.2f}",
            'unit': '%'
        })
    
    # 资产负债率
    if 'debtToEquity' in info and info['debtToEquity']:
        financial_data.append({
            'indicator': '资产负债率',
            'value': f"{info['debtToEquity'] * 100:.2f}",
            'unit': '%'
        })
    
    # 流动比率
    if 'currentRatio' in info and info['currentRatio']:
        financial_data.append({
            'indicator': '流动比率',
            'value': f"{info['currentRatio']:.2f}",
            'unit': ''
        })
    
    # 速动比率
    if 'quickRatio' in info and info['quickRatio']:
        financial_data.append({
            'indicator': '速动比率',
            'value': f"{info['quickRatio']:.2f}",
            'unit': ''
        })
    
    return financial_data

def get_market_indices_data(period="3mo"):
    """获取主要市场指数数据"""
    try:
        indices = {
            'SSE': '000001.SS',      # 上证指数
            'SZSE': '399002.SZ',     # 深证成指
            'CSI300': '000300.SS'    # 沪深300
        }
        
        market_data = {}
        for name, code in indices.items():
            try:
                ticker = yf.Ticker(code)
                hist_data = ticker.history(period=period)
                if not hist_data.empty:
                    # 计算基础技术指标
                    hist_data = calculate_technical_indicators(hist_data)
                    market_data[name] = hist_data
                else:
                    print(f"获取{name}({code})数据失败")
            except Exception as e:
                print(f"获取{name}({code})数据失败: {e}")
        
        return market_data
    except Exception as e:
        print(f"获取市场指数数据失败: {e}")
        return {}

def calculate_market_environment_factor(market_data):
    """计算市场环境因子"""
    try:
        if not market_data:
            return {'factor': 0, 'regime': 'neutral', 'details': {}}
        
        environment_scores = []
        details = {}
        
        for index_name, df in market_data.items():
            if df.empty:
                continue
                
            latest = df.iloc[-1]
            score = 0
            index_details = {}
            
            # 1. 趋势方向 (权重40%)
            if 'MA5' in df.columns and 'MA20' in df.columns:
                if latest['Close'] > latest['MA20']:
                    trend_score = 0.4 if latest['MA5'] > latest['MA20'] else 0.2
                else:
                    trend_score = -0.4 if latest['MA5'] < latest['MA20'] else -0.2
                score += trend_score
                index_details['趋势'] = '看涨' if trend_score > 0 else '看跌'
            
            # 2. 动量强度 (权重30%)
            if len(df) >= 5:
                recent_return = (latest['Close'] / df.iloc[-5]['Close'] - 1) * 100
                if recent_return > 2:
                    momentum_score = 0.3
                elif recent_return > 0:
                    momentum_score = 0.15
                elif recent_return > -2:
                    momentum_score = -0.15
                else:
                    momentum_score = -0.3
                score += momentum_score
                index_details['5日涨跌幅'] = f"{recent_return:.2f}%"
            
            # 3. 波动率环境 (权重20%)
            if len(df) >= 20:
                returns = df['Close'].pct_change().dropna()
                volatility = returns.std() * (252 ** 0.5) * 100  # 年化波动率
                if volatility < 15:  # 低波动
                    vol_score = 0.1
                elif volatility < 25:  # 中等波动
                    vol_score = 0
                else:  # 高波动
                    vol_score = -0.2
                score += vol_score
                index_details['年化波动率'] = f"{volatility:.1f}%"
            
            # 4. RSI超买超卖 (权重10%)
            if 'RSI' in df.columns:
                rsi = latest['RSI']
                if rsi > 70:
                    rsi_score = -0.1  # 超买，负面
                elif rsi < 30:
                    rsi_score = 0.1   # 超卖，正面
                else:
                    rsi_score = 0
                score += rsi_score
                index_details['RSI'] = f"{rsi:.1f}"
            
            environment_scores.append(score)
            details[index_name] = index_details
        
        # 计算综合市场因子
        if environment_scores:
            avg_score = sum(environment_scores) / len(environment_scores)
            # 标准化到[-1, 1]
            market_factor = max(-1, min(1, avg_score))
            
            # 判断市场环境
            if market_factor > 0.3:
                regime = 'bullish'
            elif market_factor < -0.3:
                regime = 'bearish'
            else:
                regime = 'neutral'
        else:
            market_factor = 0
            regime = 'neutral'
        
        return {
            'factor': market_factor,
            'regime': regime,
            'details': details,
            'scores': environment_scores
        }
    
    except Exception as e:
        print(f"计算市场环境因子失败: {e}")
        return {'factor': 0, 'regime': 'neutral', 'details': {}}


def process_institutional_data(institutional_holders):
    """处理机构持股数据"""
    institutional_data = []
    if institutional_holders is not None and not institutional_holders.empty:
        for _, row in institutional_holders.iterrows():
            # 处理日期格式
            date_reported = safe_get(row, ['Date Reported', 'dateReported', 'date_reported'], '未知')
            if date_reported != '未知' and pd.notna(date_reported):
                try:
                    # 如果是字符串格式的日期，先转换为datetime
                    if isinstance(date_reported, str):
                        # 处理GMT格式的日期
                        if 'GMT' in date_reported:
                            date_obj = datetime.strptime(date_reported, '%a, %d %b %Y %H:%M:%S GMT')
                        else:
                            # 尝试其他常见格式
                            date_obj = pd.to_datetime(date_reported)
                    else:
                        date_obj = pd.to_datetime(date_reported)
                    
                    # 转换为YYYY.MM.DD格式
                    formatted_date = date_obj.strftime('%Y.%m.%d')
                except:
                    formatted_date = '未知'
            else:
                formatted_date = '未知'
            
            institutional_data.append({
                'holder': safe_get(row, ['Holder', 'holder', 'Name', 'name'], '未知'),
                'shares': int(safe_get(row, ['Shares', 'shares'], 0)),
                'date_reported': formatted_date
            })
    
    return institutional_data 