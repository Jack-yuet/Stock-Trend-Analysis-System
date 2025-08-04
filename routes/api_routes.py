from flask import Blueprint, jsonify, request
import pandas as pd
from stock_mapping import add_stock_suffix
from services.stock_service import get_stock_data, process_institutional_data, get_market_indices_data, calculate_market_environment_factor
from utils.stock_utils import calculate_kline_data
from services.trend_analysis_service import analyze_stock_trend
from utils.stock_mapping import stock_mapping
import sys
import os
import json
from datetime import datetime

# 添加当前目录到Python路径，以便导入测试模块
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# 创建API蓝图
api_bp = Blueprint('api', __name__)

@api_bp.route('/search', methods=['POST'])
def search_stock():
    """搜索股票API"""
    data = request.get_json()
    stock_input = data.get('stock_name', '').strip()
    period = data.get('period', '1y')  # 默认1年
    
    if not stock_input:
        return jsonify({'success': False, 'message': '请输入股票代码'})
    
    # 验证时间范围
    valid_periods = ['1y', '3y', '7y']
    if period not in valid_periods:
        period = '1y'
    
    print(f"正在查询股票: {stock_input}, 时间范围: {period}")
    
    # 自动添加股票代码后缀
    stock_code = add_stock_suffix(stock_input)
    print(f"处理后的股票代码: {stock_code}")
    
    stock_data = get_stock_data(stock_code, period)
    
    if stock_data:
        # 处理历史数据，按从近到远排序
        hist_df = stock_data['hist_data'].sort_index(ascending=False)
        
        # 获取K线形态数据并按日期汇总
        try:
            analysis_result = analyze_stock_trend(stock_code, period)
            patterns_by_date = {}
            if 'structured_candlestick_patterns' in analysis_result:
                for pattern in analysis_result['structured_candlestick_patterns']:
                    # 确保日期格式为YYYY-MM-DD
                    pattern_date = pattern['date'].split(' ')[0] if pattern['date'] else ''
                    if pattern_date:
                        if pattern_date not in patterns_by_date:
                            patterns_by_date[pattern_date] = []
                        # 组合形态名称和位置信息
                        pattern_with_position = f"{pattern['name']}（{pattern['position']}）"
                        patterns_by_date[pattern_date].append(pattern_with_position)
        except Exception as e:
            print(f"获取K线形态数据失败: {e}")
            patterns_by_date = {}
        
        hist_data = []
        
        # 限制hist_df只取最近30天的数据
        recent_hist_df = hist_df.head(30)
        
        for date, row in recent_hist_df.iterrows():
            date_str = date.strftime('%Y-%m-%d')
            # 获取当日的K线形态
            day_patterns = patterns_by_date.get(date_str, [])
            patterns_text = ', '.join(day_patterns) if day_patterns else ''
            
            hist_data.append({
                'date': date_str,
                'open': round(row['Open'], 2),
                'high': round(row['High'], 2),
                'low': round(row['Low'], 2),
                'close': round(row['Close'], 2),
                'volume': int(row['Volume']),
                'daily_return': round(row['Daily_Return'], 2) if pd.notna(row['Daily_Return']) else 0,
                'patterns': patterns_text
            })
        
        # 计算K线图数据（包含技术指标）
        kline_daily = calculate_kline_data(stock_data['hist_data'], 'D')
        
        # 处理基本信息
        info = stock_data['info']
        basic_info = {
            'name': info.get('longName', '未知'),
            'code': stock_code,
            'industry': info.get('industry', '未知'),
            'sector': info.get('sector', '未知'),
            'market_cap': info.get('marketCap', 0),
            'current_price': info.get('currentPrice', 0),
            'pe_ratio': info.get('trailingPE', 0),
            'dividend_yield': info.get('dividendYield', 0),
            'beta': info.get('beta', 0),
            'fifty_two_week_high': info.get('fiftyTwoWeekHigh', 0),
            'fifty_two_week_low': info.get('fiftyTwoWeekLow', 0)
        }
        
        # 处理机构持股信息
        institutional_data = process_institutional_data(stock_data['institutional_holders'])
        
        print(f"成功获取 {basic_info['name']} 的数据，共 {len(hist_data)} 条交易记录")
        return jsonify({
            'success': True,
            'basic_info': basic_info,
            'hist_data': hist_data,
            'institutional_holders': institutional_data,
            'financial_data': stock_data['financial_data'],
            'kline_data': {
                'daily': kline_daily
            },
            'period': period,
            'total_records': len(hist_data)
        })
    else:
        return jsonify({
            'success': False, 
            'message': f'未找到股票名称 "{stock_input}" 的数据。请检查：\n1. 股票名称是否正确\n2. 是否包含正确的后缀（如 .SS、.SZ、.HK 等）\n3. 该股票是否仍在交易\n4. 网络连接是否正常'
        })

@api_bp.route('/kline_data/<stock_code>')
def get_kline_data(stock_code):
    """获取K线图数据API"""
    try:
        # 获取查询参数
        period = request.args.get('period', '1y')
        interval = request.args.get('interval', 'D')
        
        # 验证参数
        valid_periods = ['1y', '3y', '7y']
        valid_intervals = ['D', 'W', 'M']
        
        if period not in valid_periods:
            period = '1y'
        if interval not in valid_intervals:
            interval = 'D'
        
        # 自动添加股票代码后缀
        full_code = add_stock_suffix(stock_code)
        
        # 获取股票数据
        stock_data = get_stock_data(full_code, period)
        
        if stock_data:
            # 计算K线图数据
            kline_data = calculate_kline_data(stock_data['hist_data'], interval)
            
            return jsonify({
                'success': True,
                'kline_data': kline_data,
                'period': period,
                'interval': interval
            })
        else:
            return jsonify({
                'success': False,
                'message': f'未找到股票代码 "{stock_code}" 的数据'
            })
            
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'获取K线图数据失败: {str(e)}'
        })

@api_bp.route('/market_environment', methods=['GET'])
def get_market_environment():
    """获取市场环境数据的专用接口"""
    try:
        period = request.args.get('period', '3mo')
        
        # 获取市场环境数据
        market_data = get_market_indices_data(period=period)
        market_environment = calculate_market_environment_factor(market_data)
        
        return jsonify({
            'success': True,
            'market_environment': market_environment
        })
        
    except Exception as e:
        print(f"获取市场环境数据失败: {e}")
        return jsonify({
            'success': False,
            'error': f'获取市场环境数据失败: {str(e)}'
        }), 500

@api_bp.route('/trend_analysis', methods=['POST'])
def get_trend_analysis():
    """获取趋势分析API"""
    try:
        data = request.get_json()
        stock_input = data.get('stock_code', '').strip()
        period = data.get('period', '1y')  # 默认1年
        provided_market_env = data.get('market_environment')  # 可选的市场环境数据
        
        if not stock_input:
            return jsonify({'success': False, 'message': '请输入股票代码'})
        
        # 验证时间范围
        valid_periods = ['1y', '3y', '7y']
        if period not in valid_periods:
            period = '1y'
        
        # 自动添加股票代码后缀
        stock_code = add_stock_suffix(stock_input)
        
        # 获取股票分析结果
        analysis_result = analyze_stock_trend(stock_code, period)
        if not analysis_result:
            return jsonify({'success': False, 'message': '无法获取股票数据'})
        
        # 获取或使用提供的市场环境数据
        if provided_market_env:
            # 使用批量分析时提供的市场环境数据
            market_environment = provided_market_env
        else:
            # 单独分析时获取市场环境数据
            try:
                market_data = get_market_indices_data(period="3mo")
                market_environment = calculate_market_environment_factor(market_data)
            except Exception as e:
                print(f"获取市场环境数据失败: {e}")
                market_environment = {'factor': 0, 'regime': 'neutral', 'details': {}}
        
        # 格式化返回结果
        formatted_result = {
            'success': True,
            'stock_code': stock_code,
            'period': period,
            'candlestick_patterns': [],
            'technical_indicators': [],
            'support_resistance': [],
            'all_levels': [],
            'trend_conclusion': analysis_result.get('综合趋势判断', ''),
            'detailed_summary': analysis_result.get('详细分析总结', ''),
            # 保留原始数据用于评分计算
            '技术指标信号': analysis_result.get('技术指标信号', {}),
            'K线形态': analysis_result.get('K线形态', {}),
            'structured_candlestick_patterns': analysis_result.get('structured_candlestick_patterns', []),
            'market_environment': market_environment  # 新增市场环境因子
        }
        
        # 格式化K线形态数据
        patterns = analysis_result.get('K线形态', {})
        pattern_meanings = analysis_result.get('形态含义', {})
        for pattern, value in patterns.items():
            if value != 0:
                signal = "看涨" if value > 0 else "看跌"
                status = f"{signal} (强度: {abs(value)})"
                status_class = "pattern-bullish" if value > 0 else "pattern-bearish"
            else:
                if pattern in ['锤子线', '启明星', '看涨吞没', '多头吞没', '早晨之星', '刺穿线', '倒锤子线']:
                    status = "未检测到明显形态"
                    status_class = "pattern-neutral"
                elif pattern in ['上吊线', '黄昏星', '看跌吞没', '空头吞没', '乌云盖顶', '流星线', '跌破支撑长阴线']:
                    status = "形态不成立"
                    status_class = "pattern-neutral"
                elif pattern in ['看涨十字星', '看跌十字星', '十字星']:
                    status = "形态弱，非关键区域"
                    status_class = "pattern-weak"
                else:
                    status = "未检测到明显形态"
                    status_class = "pattern-neutral"
            
            formatted_result['candlestick_patterns'].append({
                'pattern': pattern,
                'status': status,
                'status_class': status_class,
                'meaning': pattern_meanings.get(pattern, '')
            })
        
        # 格式化技术指标数据
        signals = analysis_result.get('技术指标信号', {})
        for indicator, signal in signals.items():
            # 确定信号样式类
            if '看涨' in signal or '共振看涨' in signal:
                signal_class = "signal-bullish"
            elif '看跌' in signal or '共振看跌' in signal:
                signal_class = "signal-bearish"
            elif '超买' in signal:
                signal_class = "signal-overbought"
            elif '超卖' in signal:
                signal_class = "signal-oversold"
            else:
                signal_class = "signal-neutral"
            
            formatted_result['technical_indicators'].append({
                'indicator': indicator,
                'signal': signal,
                'signal_class': signal_class
            })
        
        # 格式化支撑阻力数据
        levels = analysis_result.get('支撑阻力位', {})
        support_detail = levels.get('支撑位详情', {})
        resistance_detail = levels.get('阻力位详情', {})
        
        # 检查支撑位详情是否存在且不为空
        if support_detail and isinstance(support_detail, dict) and support_detail.get('价格', 0) > 0:
            formatted_result['support_resistance'].append({
                'type': '支撑',
                'price': support_detail.get('价格', 0),
                'strength': support_detail.get('强度', ''),
                'touches': support_detail.get('触碰次数', 0),
                'distance': support_detail.get('当前距离', ''),
                'strength_class': f"strength-{support_detail.get('强度', 'weak').lower()}"
            })
        
        # 检查阻力位详情是否存在且不为空
        if resistance_detail and isinstance(resistance_detail, dict) and resistance_detail.get('价格', 0) > 0:
            formatted_result['support_resistance'].append({
                'type': '阻力',
                'price': resistance_detail.get('价格', 0),
                'strength': resistance_detail.get('强度', ''),
                'touches': resistance_detail.get('触碰次数', 0),
                'distance': resistance_detail.get('当前距离', ''),
                'strength_class': f"strength-{resistance_detail.get('强度', 'weak').lower()}"
            })
        
        # 格式化所有支撑阻力位数据
        all_supports = levels.get('所有支撑位', [])
        all_resistances = levels.get('所有阻力位', [])
        
        # 确保数据是列表格式
        if isinstance(all_supports, list):
            for support in all_supports[:5]:  # 显示前5个
                if isinstance(support, dict):
                    formatted_result['all_levels'].append({
                        'type': '支撑',
                        'price': support.get('价格', 0),
                        'strength': support.get('强度', ''),
                        'touches': support.get('触碰次数', 0),
                        'distance': support.get('距离', ''),
                        'strength_class': f"strength-{support.get('强度', 'weak').lower()}"
                    })
        
        if isinstance(all_resistances, list):
            for resistance in all_resistances[:5]:  # 显示前5个
                if isinstance(resistance, dict):
                    formatted_result['all_levels'].append({
                        'type': '阻力',
                        'price': resistance.get('价格', 0),
                        'strength': resistance.get('强度', ''),
                        'touches': resistance.get('触碰次数', 0),
                        'distance': resistance.get('距离', ''),
                        'strength_class': f"strength-{resistance.get('强度', 'weak').lower()}"
                    })
        
        # 评分记录由前端通过单独的API调用处理
        
        # 转换NumPy数据类型为Python原生类型
        formatted_result = convert_numpy_types(formatted_result)
        
        return jsonify(formatted_result)
        
    except Exception as e:
        print(f"趋势分析出错: {str(e)}")
        return jsonify({
            'success': False,
            'message': f'趋势分析失败: {str(e)}'
        })

def record_score_history(stock_code, analysis_result, frontend_score=None):
    """记录评分历史到localStorage"""
    try:
        # 使用前端传递的评分，如果没有则使用后端计算
        if frontend_score is not None:
            final_score = frontend_score
        else:
            final_score = calculate_final_score(analysis_result)
        
        # 创建评分记录
        score_record = {
            'timestamp': datetime.now().isoformat(),
            'stockCode': stock_code,
            'stockName': analysis_result.get('stock_name', ''),
            'finalScore': final_score,
            'trend_conclusion': analysis_result.get('trend_conclusion', ''),
            'technical_indicators': analysis_result.get('technical_indicators', []),
            'candlestick_patterns': analysis_result.get('candlestick_patterns', []),
            'support_resistance': analysis_result.get('support_resistance', []),
            'detailed_summary': analysis_result.get('detailed_summary', '')
        }
        
        # 这里只是打印，实际存储由前端JavaScript处理
        print(f"评分记录: {stock_code} - {final_score}")
        
    except Exception as e:
        print(f"记录评分历史失败: {str(e)}")

def extract_signals_from_api(analysis_result):
    """从API返回的数据中提取技术指标信号"""
    signals = {}
    
    # 处理API返回的technical_indicators数组格式
    if analysis_result.get('technical_indicators') and isinstance(analysis_result['technical_indicators'], list):
        for indicator in analysis_result['technical_indicators']:
            if isinstance(indicator, dict) and indicator.get('indicator') and indicator.get('signal'):
                signals[indicator['indicator']] = indicator['signal']
    
    # 如果API返回的是原始的技术指标信号对象格式，也支持
    if analysis_result.get('技术指标信号') and isinstance(analysis_result['技术指标信号'], dict):
        signals.update(analysis_result['技术指标信号'])
    
    return signals

def convert_numpy_types(obj):
    """递归转换NumPy数据类型为Python原生类型"""
    import numpy as np
    
    if isinstance(obj, dict):
        return {key: convert_numpy_types(value) for key, value in obj.items()}
    elif isinstance(obj, list):
        return [convert_numpy_types(item) for item in obj]
    elif isinstance(obj, np.integer):
        return int(obj)
    elif isinstance(obj, np.floating):
        return float(obj)
    elif isinstance(obj, np.ndarray):
        return obj.tolist()
    else:
        return obj

def extract_patterns_from_api(analysis_result):
    """从API返回的数据中提取K线形态"""
    patterns = []
    
    # 处理API返回的candlestick_patterns数组格式
    if analysis_result.get('candlestick_patterns') and isinstance(analysis_result['candlestick_patterns'], list):
        for pattern in analysis_result['candlestick_patterns']:
            if isinstance(pattern, dict) and pattern.get('pattern') and pattern.get('status'):
                # 只包含有效的形态
                status = pattern['status']
                if not any(keyword in status for keyword in ['未检测到明显形态', '形态不成立', '形态弱']):
                    patterns.append(pattern['pattern'])
    
    # 如果API返回的是原始的K线形态对象格式，也支持
    if analysis_result.get('K线形态') and isinstance(analysis_result['K线形态'], dict):
        for pattern, value in analysis_result['K线形态'].items():
            if value != 0:
                patterns.append(pattern)
    
    return patterns

def calculate_final_score(analysis_result):
    """计算最终评分 - 与前端ScoreEngine保持一致"""
    try:
        # 1. 综合趋势判断（权重33%）
        trend_score = calculate_trend_score(analysis_result) * 0.825  # 33/40
        
        # 2. 技术指标信号（权重28%）
        technical_score, consistency_bonus = calculate_technical_score(analysis_result)
        technical_score = technical_score * 0.8  # 28/35
        consistency_bonus = consistency_bonus * 0.8
        
        # 3. K线形态信号（权重18%）
        pattern_score = calculate_pattern_score(analysis_result) * 0.72  # 18/25
        
        # 4. 市场环境因子（权重9%）
        market_score = calculate_market_environment_score(analysis_result) * 0.9
        
        # 5. 趋势位置评分（权重7%）
        position_score = calculate_trend_position_score(analysis_result)
        
        # 6. 成交量修正（权重5%）
        volume_modifier = calculate_volume_modifier(analysis_result)
        volume_modifier = 1 + (volume_modifier - 1) * 0.2  # 降低成交量影响
        
        # 7. 计算最终得分
        total_score = max(0, trend_score + technical_score + consistency_bonus + pattern_score + market_score + position_score)
        final_score = total_score * volume_modifier
        
        # 标准化到0-10分范围：将得分除以10
        final_score = final_score / 10
        
        # 限制在0-10分范围内
        final_score = max(0, min(10, final_score))
        
        return round(final_score, 1)
        
    except Exception as e:
        print(f"评分计算错误: {e}")
        return 0.0

def calculate_trend_score(analysis_result):
    """计算趋势得分"""
    # 从API返回的数据中提取技术指标信号
    signals = extract_signals_from_api(analysis_result)
    tsi = 0
    
    # MA5斜率标准化（权重50%）
    ma5_signal = signals.get('MA5vsMA20', '')
    ma5_slope = 0.8 if '看涨' in ma5_signal else (-0.8 if '看跌' in ma5_signal else 0)
    tsi += 0.5 * ma5_slope
    
    # MA20斜率标准化（权重30%）
    ma20_signal = signals.get('MA20vsMA50', '')
    ma20_slope = 0.8 if '看涨' in ma20_signal else (-0.8 if '看跌' in ma20_signal else 0)
    tsi += 0.3 * ma20_slope
    
    # ADX方向强度（权重20%）
    adx_signal = signals.get('ADX趋势强度', '')
    adx_strength = 1.0 if '强趋势' in adx_signal else (0.5 if '中等趋势' in adx_signal else 0.2)
    tsi += 0.2 * adx_strength
    
    # 限制TSI范围并转换为得分
    tsi = max(-1, min(1, tsi))
    return tsi * 40

def calculate_technical_score(analysis_result):
    """计算技术指标得分"""
    signals = extract_signals_from_api(analysis_result)
    core_indicators = ['MACD', 'RSI', 'KDJ', '布林带', 'OBV能量', '动量', '变化率']
    
    signal_strengths = []
    bullish_count = 0
    bearish_count = 0
    
    for indicator in core_indicators:
        signal = signals.get(indicator, '')
        if not signal:
            continue
            
        strength = calculate_signal_strength(signal)
        signal_strengths.append(strength)
        
        if strength > 0:
            bullish_count += 1
        elif strength < 0:
            bearish_count += 1
    
    # 计算平均信号强度
    if signal_strengths:
        avg_strength = sum(signal_strengths) / len(signal_strengths)
        base_score = avg_strength * 35
    else:
        base_score = 0
    
    # 一致性修正
    total_signals = len(signal_strengths)
    consistency_bonus = 0
    if total_signals > 0:
        max_directional = max(bullish_count, bearish_count)
        if max_directional >= 4:
            consistency_ratio = max_directional / total_signals
            consistency_bonus = (consistency_ratio - 0.5) * 5
    
    return base_score, consistency_bonus

def calculate_signal_strength(signal):
    """计算信号强度"""
    signal_lower = signal.lower()
    
    if any(keyword in signal_lower for keyword in ['强烈看涨', '共振看涨', '金叉', '超卖']):
        return 0.8
    elif any(keyword in signal_lower for keyword in ['看涨', '加速']):
        return 0.6
    elif any(keyword in signal_lower for keyword in ['强烈看跌', '共振看跌', '死叉', '超买']):
        return -0.8
    elif any(keyword in signal_lower for keyword in ['看跌', '减速']):
        return -0.6
    elif any(keyword in signal_lower for keyword in ['中性', '正常']):
        return 0
    
    return 0

def calculate_pattern_score(analysis_result):
    """计算K线形态得分"""
    patterns = extract_patterns_from_api(analysis_result)
    total_score = 0
    
    for pattern in patterns:
        pattern_lower = pattern.lower()
        
        # 多根组合看涨形态
        if any(keyword in pattern_lower for keyword in ['启明星', '吞没', '三白兵', '刺穿线']):
            total_score += 1.0 * 1.3  # 基础分 * 成交量修正
        # 单根看涨形态
        elif any(keyword in pattern_lower for keyword in ['锤子', '十字星', '流星']):
            total_score += 0.5 * 1.2
        # 多根组合看跌形态
        elif any(keyword in pattern_lower for keyword in ['黄昏星', '三乌鸦', '乌云盖顶']):
            total_score -= 1.0 * 1.3
        # 单根看跌形态
        elif any(keyword in pattern_lower for keyword in ['上吊线', '射击之星']):
            total_score -= 0.5 * 1.2
    
    return total_score * 25  # 应用权重

def calculate_market_environment_score(analysis_result):
    """计算市场环境因子得分"""
    try:
        market_env = analysis_result.get('market_environment', {})
        factor = market_env.get('factor', 0)
        regime = market_env.get('regime', 'neutral')
        
        # 根据市场环境调整得分
        if regime == 'bullish':
            score = 0.5
        elif regime == 'bearish':
            score = -0.5
        else:  # neutral
            score = 0
        
        # 根据因子强度调整
        score = score * (1 + abs(factor))
        
        return score
        
    except Exception as e:
        print(f"市场环境评分计算错误: {e}")
        return 0.0

def calculate_trend_position_score(analysis_result):
    """计算趋势位置评分"""
    try:
        # 简化的趋势位置评分
        # 这里可以根据支撑阻力位、价格位置等信息计算
        # 暂时返回0，保持与前端一致
        return 0.0
        
    except Exception as e:
        print(f"趋势位置评分计算错误: {e}")
        return 0.0

def calculate_volume_modifier(analysis_result):
    """计算成交量修正系数"""
    signals = extract_signals_from_api(analysis_result)
    volume_signal = signals.get('成交量', '')
    
    if not volume_signal:
        return 1.0
    
    volume_lower = volume_signal.lower()
    
    if '放量' in volume_lower:
        volume_ratio = 1.5
    elif '缩量' in volume_lower:
        volume_ratio = 0.5
    else:
        volume_ratio = 1.0
    
    # 计算修正系数：min(1.3, max(0.7, 1±(当前成交量/20日平均成交量 - 1)))
    modifier = min(1.3, max(0.7, 1 + (volume_ratio - 1) * 0.3))
    
    return modifier

@api_bp.route('/record_score', methods=['POST'])
def record_score():
    """记录前端计算的评分API"""
    try:
        data = request.get_json()
        stock_code = data.get('stock_code', '')
        analysis_result = data.get('analysis_result', {})
        frontend_score = data.get('frontend_score', None)
        
        if not stock_code:
            return jsonify({'success': False, 'message': '股票代码不能为空'})
        
        # 记录评分历史
        record_score_history(stock_code, analysis_result, frontend_score)
        
        return jsonify({'success': True, 'message': '评分记录成功'})
        
    except Exception as e:
        print(f"记录评分失败: {str(e)}")
        return jsonify({
            'success': False,
            'message': f'记录评分失败: {str(e)}'
        })

@api_bp.route('/save_batch_results', methods=['POST'])
def save_batch_results():
    """保存批量分析结果到文件"""
    try:
        data = request.get_json()
        results_data = data.get('results_data', {})
        
        # 创建results目录（如果不存在）
        results_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'results')
        os.makedirs(results_dir, exist_ok=True)
        
        # 生成文件名
        timestamp = datetime.now().strftime('%Y%m%d_%H%M%S')
        filename = f'batch_results_{timestamp}.json'
        filepath = os.path.join(results_dir, filename)
        
        # 保存结果到文件
        with open(filepath, 'w', encoding='utf-8') as f:
            json.dump(results_data, f, ensure_ascii=False, indent=2)
        
        return jsonify({
            'success': True,
            'filename': filename,
            'message': '批量分析结果保存成功'
        })
        
    except Exception as e:
        print(f"保存批量分析结果失败: {str(e)}")
        return jsonify({
            'success': False,
            'message': f'保存批量分析结果失败: {str(e)}'
        })

@api_bp.route('/get_batch_results/<filename>')
def get_batch_results(filename):
    """获取批量分析结果"""
    try:
        # 验证文件名格式
        if not filename.startswith('batch_results_') or not filename.endswith('.json'):
            return jsonify({
                'success': False,
                'message': '无效的文件名'
            })
        
        # 构建文件路径
        results_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'results')
        filepath = os.path.join(results_dir, filename)
        
        # 检查文件是否存在
        if not os.path.exists(filepath):
            return jsonify({
                'success': False,
                'message': '文件不存在'
            })
        
        # 读取结果文件
        with open(filepath, 'r', encoding='utf-8') as f:
            results_data = json.load(f)
        
        return jsonify({
            'success': True,
            'results_data': results_data
        })
        
    except Exception as e:
        print(f"获取批量分析结果失败: {str(e)}")
        return jsonify({
            'success': False,
            'message': f'获取批量分析结果失败: {str(e)}'
        })

@api_bp.route('/get_stock_list')
def get_stock_list():
    """获取股票列表API"""
    try:
        # 只返回enable_batch为true的股票
        stock_info = [item for item in stock_mapping.get_all_stocks() if item.get('enable_batch', True)]
        stock_list = [item['code'] for item in stock_info]
        return jsonify({
            'success': True,
            'stock_list': stock_list,
            'stock_info': stock_info,
            'count': len(stock_list)
        })
    except Exception as e:
        return jsonify({
            'success': False,
            'message': f'读取股票列表失败: {str(e)}'
        })

 