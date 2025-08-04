"""
趋势分析服务模块
整合各个子模块，提供完整的趋势分析功能
"""

import yfinance as yf
import pandas as pd
from .technical_indicators import calculate_technical_indicators, analyze_trend_signals
from .candlestick_patterns import detect_candlestick_patterns
from .support_resistance import calculate_support_resistance
from .trend_judgment import generate_comprehensive_trend_judgment

def analyze_stock_trend(stock_code, period="1y"):
    """
    分析股票趋势
    Args:
        stock_code: 股票代码
        period: 分析周期，默认1年
    Returns:
        dict: 包含完整分析结果的字典
    """
    try:
        # 获取股票数据
        stock = yf.Ticker(stock_code)
        df = stock.history(period=period)
        
        if df.empty:
            return {"error": "无法获取股票数据"}
        
        # 计算技术指标
        df = calculate_technical_indicators(df)
        
        # 分析趋势信号
        signals = analyze_trend_signals(df)
        
        # 检测K线形态（适配结构化输出）
        patterns, pattern_meanings, structured_patterns = detect_candlestick_patterns(df)
        
        # 计算支撑阻力位
        levels = calculate_support_resistance(df)
        
        # 生成综合趋势判断
        judgment, detailed_summary = generate_comprehensive_trend_judgment(
            signals, patterns, levels, pattern_meanings
        )
        
        # 获取当前价格信息
        current_price = df['Close'].iloc[-1]
        price_change = df['Close'].iloc[-1] - df['Close'].iloc[-2] if len(df) > 1 else 0
        price_change_pct = (price_change / df['Close'].iloc[-2] * 100) if len(df) > 1 else 0
        
        # 构建返回结果
        result = {
            "股票代码": stock_code,
            "当前价格": round(current_price, 2),
            "价格变化": round(price_change, 2),
            "涨跌幅": round(price_change_pct, 2),
            "分析周期": period,
            "技术指标信号": signals,
            "K线形态": patterns,
            "形态含义": pattern_meanings,
            "支撑阻力位": levels,
            "综合趋势判断": judgment,
            "详细分析总结": detailed_summary,
            "分析时间": pd.Timestamp.now().strftime("%Y-%m-%d %H:%M:%S"),
            "structured_candlestick_patterns": structured_patterns
        }
        
        return result
        
    except Exception as e:
        return {"error": f"分析过程中出现错误: {str(e)}"}

def get_stock_info(stock_code):
    """
    获取股票基本信息
    Args:
        stock_code: 股票代码
    Returns:
        dict: 股票基本信息
    """
    try:
        stock = yf.Ticker(stock_code)
        info = stock.info
        
        return {
            "股票代码": stock_code,
            "公司名称": info.get('longName', '未知'),
            "行业": info.get('industry', '未知'),
            "市值": info.get('marketCap', 0),
            "52周最高": info.get('fiftyTwoWeekHigh', 0),
            "52周最低": info.get('fiftyTwoWeekLow', 0),
            "平均成交量": info.get('averageVolume', 0)
        }
    except Exception as e:
        return {"error": f"获取股票信息失败: {str(e)}"} 