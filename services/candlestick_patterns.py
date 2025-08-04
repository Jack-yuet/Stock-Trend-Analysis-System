"""
K线形态检测模块
包含各种K线形态的检测函数
"""

import talib
import pandas as pd

# 形态配置表
CANDLESTICK_CONFIG = [
    {"name": "锤子线", "talib_func": "CDLHAMMER", "direction": "bullish"},
    {"name": "启明星", "talib_func": "CDLMORNINGSTAR", "direction": "bullish"},
    {"name": "看涨吞没", "talib_func": "CDLENGULFING", "direction": "bullish", "value": 100},
    {"name": "看跌吞没", "talib_func": "CDLENGULFING", "direction": "bearish", "value": -100},
    {"name": "十字星", "talib_func": "CDLDOJI", "direction": "neutral"},
    {"name": "三白兵", "talib_func": "CDL3WHITESOLDIERS", "direction": "bullish"},
    {"name": "三乌鸦", "talib_func": "CDL3BLACKCROWS", "direction": "bearish"},
    {"name": "上吊线", "talib_func": "CDLHANGINGMAN", "direction": "bearish"},
    {"name": "黄昏星", "talib_func": "CDLEVENINGSTAR", "direction": "bearish"},
    {"name": "乌云盖顶", "talib_func": "CDLDARKCLOUDCOVER", "direction": "bearish"},
    {"name": "刺穿线", "talib_func": "CDLPIERCING", "direction": "bullish"},
    {"name": "流星线", "talib_func": "CDLSHOOTINGSTAR", "direction": "bearish"},
    {"name": "倒锤子线", "talib_func": "CDLINVERTEDHAMMER", "direction": "bullish"},
    {"name": "上升三法", "talib_func": "CDLRISEFALL3METHODS", "direction": "bullish", "value": 100},
    {"name": "下降三法", "talib_func": "CDLRISEFALL3METHODS", "direction": "bearish", "value": -100},
]

# 形态含义
PATTERN_MEANINGS = {
    "锤子线": "底部反转信号，下影线长，实体小，显示买盘力量",
    "启明星": "底部反转信号，三根K线组成",
    "看涨吞没": "小阴线被次日长阳线完全吞没，反转信号强烈",
    "看跌吞没": "小阳线被次日长阴线完全吞没，反转信号强烈",
    "十字星": "开盘收盘价相同，显示多空力量平衡",
    "三白兵": "连续三根阳线，每根都创新高，强势上涨信号",
    "三乌鸦": "连续三根阴线，预示下跌",
    "上吊线": "顶部反转信号，上影线长，实体小，显示卖盘力量",
    "黄昏星": "顶部反转信号，三根K线组成，预示下跌",
    "乌云盖顶": "顶部反转信号，第二根K线开盘价高于前一根最高价",
    "刺穿线": "底部反转信号，第二根K线收盘价高于前一根中点",
    "流星线": "顶部反转信号，上影线长，实体小",
    "倒锤子线": "底部反转信号，上影线长，实体小",
    "上升三法": "三根小K线夹在大K线中，趋势持续信号",
    "下降三法": "三根小K线夹在大K线中，趋势持续信号",
    "跌破支撑长阴线": "强烈下行确认，突破结构位置"
}

# 信号强度分级
def get_strength_level(val):
    abs_val = abs(val)
    if abs_val >= 100:
        return "强"
    elif abs_val >= 50:
        return "中"
    elif abs_val > 0:
        return "弱"
    else:
        return "无"
    
# 判断形态出现位置（顶部/底部/中性）
def get_position(close, closes):
    if close >= closes.quantile(0.66):
        return "顶部"
    elif close <= closes.quantile(0.33):
        return "底部"
    else:
        return "中性"

def detect_candlestick_patterns(df, window=30):
    """批量检测K线形态，输出结构化结果"""
    patterns = {}
    pattern_meanings = PATTERN_MEANINGS.copy()
    structured_patterns = []
    closes = df['Close']
    dates = df.index if hasattr(df.index, 'values') else pd.RangeIndex(len(df))

    for conf in CANDLESTICK_CONFIG:
        func = getattr(talib, conf["talib_func"])
        # 特殊处理：吞没、三法需要区分正负
        if conf["name"] in ["看涨吞没", "看跌吞没"]:
            arr = func(df['Open'], df['High'], df['Low'], df['Close'])
            if conf["name"] == "看涨吞没":
                mask = arr == 100
            else:
                mask = arr == -100
        elif conf["name"] in ["上升三法", "下降三法"]:
            arr = func(df['Open'], df['High'], df['Low'], df['Close'])
            if conf["name"] == "上升三法":
                mask = arr == 100
            else:
                mask = arr == -100
        elif conf["name"] == "十字星":
            arr = func(df['Open'], df['High'], df['Low'], df['Close'])
            mask = arr != 0
            for idx in range(-window, 0):
                if abs(idx) > len(df):
                    continue
                i = idx if idx >= 0 else len(df) + idx
                if mask[i]:
                    val = arr[i]
                    strength = get_strength_level(val)
                    position = get_position(closes[i], closes[-window:])
                    # 区分看涨/看跌十字星
                    if df['Close'].iloc[i] >= df['Open'].iloc[i]:
                        doji_name = "看涨十字星"
                    else:
                        doji_name = "看跌十字星"
                    structured_patterns.append({
                        "name": doji_name,
                        "index": i,
                        "date": str(dates[i]) if hasattr(dates, '__getitem__') else str(i),
                        "strength": int(val),
                        "strength_level": strength,
                        "position": position
                    })
            # patterns字典仍保留原有十字星信号
            if mask[-1]:
                patterns[conf["name"]] = int(arr[-1])
            else:
                patterns[conf["name"]] = 0
            continue
        else:
            arr = func(df['Open'], df['High'], df['Low'], df['Close'])
            mask = arr != 0
        # 检查最近window根K线
        for idx in range(-window, 0):
            if abs(idx) > len(df):
                continue
            i = idx if idx >= 0 else len(df) + idx
            if mask[i]:
                val = arr[i]
                strength = get_strength_level(val)
                position = get_position(closes[i], closes[-window:])
                structured_patterns.append({
                    "name": conf["name"],
                    "index": i,
                    "date": str(dates[i]) if hasattr(dates, '__getitem__') else str(i),
                    "strength": int(val),
                    "strength_level": strength,
                    "position": position
                })
        # 兼容旧用法：只保留最后一根K线的信号
        if mask[-1]:
            patterns[conf["name"]] = int(arr[-1])
        else:
            patterns[conf["name"]] = 0
    
    # 自定义检测跌破支撑长阴线
    if len(df) >= 2:
        current = df.iloc[-1]
        prev = df.iloc[-2]
        support_level = df.tail(20)['Low'].min()
        avg_body = abs(current['Close'] - current['Open'])
        avg_atr = df['ATR'].tail(20).mean() if 'ATR' in df.columns else 0
        if (
            current['Close'] < current['Open'] and
            current['Close'] < support_level and
            avg_atr > 0 and
            avg_body > avg_atr * 0.5
        ):
            patterns['跌破支撑长阴线'] = -100
            structured_patterns.append({
                "name": "跌破支撑长阴线",
                "index": len(df)-1,
                "date": str(dates[-1]) if hasattr(dates, '__getitem__') else str(len(df)-1),
                "strength": -100,
                "strength_level": "强",
                "position": get_position(current['Close'], closes[-window:])
            })
        else:
            patterns['跌破支撑长阴线'] = 0
    else:
        patterns['跌破支撑长阴线'] = 0

    pattern_meanings['跌破支撑长阴线'] = PATTERN_MEANINGS['跌破支撑长阴线']
    
    return patterns, pattern_meanings, structured_patterns 