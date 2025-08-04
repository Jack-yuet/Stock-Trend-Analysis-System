"""
趋势判断和总结生成模块
包含综合趋势判断和详细分析总结的生成函数
"""

def generate_comprehensive_trend_judgment(signals, patterns=None, levels=None, pattern_meanings=None):
    """生成综合趋势判断结论"""
    # 统计各类信号
    bullish_count = 0
    bearish_count = 0
    overbought_count = 0
    oversold_count = 0
    neutral_count = 0
    
    # 分类统计信号
    for signal in signals.values():
        if '看涨' in signal or '共振看涨' in signal:
            bullish_count += 1
        elif '看跌' in signal or '共振看跌' in signal:
            bearish_count += 1
        elif '超买' in signal:
            overbought_count += 1
        elif '超卖' in signal:
            oversold_count += 1
        else:
            neutral_count += 1
    
    # 分析趋势强度
    trend_strength = "弱"
    if any('强趋势' in signal for signal in signals.values()):
        trend_strength = "强"
    elif any('中等趋势' in signal for signal in signals.values()):
        trend_strength = "中等"
    
    # 分析背离情况
    divergence_signals = []
    if 'OBV能量' in signals and '背离' in signals['OBV能量']:
        divergence_signals.append('OBV背离')
    if 'MACD' in signals and 'MA趋势' in signals:
        if (signals['MACD'] == '看涨' and signals['MA趋势'] == '看跌') or \
           (signals['MACD'] == '看跌' and signals['MA趋势'] == '看涨'):
            divergence_signals.append('MACD与MA背离')
    
    # 主导周期相关
    dcperiod = signals.get('HT_DCPERIOD', '')
    dcphase = signals.get('HT_DCPHASE', '')
    trendmode = signals.get('HT_TRENDMODE', '')
    dcperiod_val = None
    dcphase_val = None
    if isinstance(dcperiod, str) and '主导周期:' in dcperiod:
        try:
            dcperiod_val = float(dcperiod.split(':')[1])
        except:
            pass
    if isinstance(dcphase, str) and '主导相位:' in dcphase:
        try:
            dcphase_val = float(dcphase.split(':')[1])
        except:
            pass
    
    # 生成综合判断
    judgment_parts = []
    # 收紧强趋势判定标准
    # 统计核心信号方向一致性
    core_signals = []
    for key in ['MACD', 'MA趋势', 'MA5vsMA20', 'MA20vsMA50', 'OBV能量', 'KDJ', '布林带', '成交量']:
        val = signals.get(key, '')
        if '看涨' in val or '共振看涨' in val:
            core_signals.append(1)
        elif '看跌' in val or '共振看跌' in val:
            core_signals.append(-1)
        else:
            core_signals.append(0)
    adx_strong = signals.get('ADX趋势强度', '') == '强趋势'
    bullish_consensus = core_signals.count(1) >= 5 and adx_strong
    bearish_consensus = core_signals.count(-1) >= 5 and adx_strong

    # 主要趋势判断（更苛刻的强趋势判定）
    if bullish_consensus:
        main_trend = "bull"
        judgment_parts.append("强势看涨趋势，强趋势确认")
    elif bearish_consensus:
        main_trend = "bear"
        judgment_parts.append("强势看跌趋势，强趋势确认")
    elif bullish_count > bearish_count + 2:
        main_trend = "bull"
        judgment_parts.append("看涨趋势")
    elif bearish_count > bullish_count + 2:
        main_trend = "bear"
        judgment_parts.append("看跌趋势")
    else:
        main_trend = "neutral"
        judgment_parts.append("趋势不明确，可能震荡整理")

    # 主导周期解读（综合趋势判断中仅简要描述）
    if dcperiod_val:
        if dcperiod_val < 15:
            judgment_parts.append("短周期主导")
        elif dcperiod_val < 30:
            judgment_parts.append("中周期主导")
        else:
            judgment_parts.append("长周期主导")
    # 主导周期相位、动能等详细内容不在结论中展开，仅在详细分析总结中体现
    if dcphase_val is not None:
        # 结合主趋势优化相位解读 - 30度精细化区间
        if main_trend == "bull":
            if dcphase_val < 30:
                judgment_parts.append(f"主导周期处于底部启动期，动能初现（{dcphase_val:.0f}°）")
            elif dcphase_val < 60:
                judgment_parts.append(f"主导周期处于初升段，趋势确立（{dcphase_val:.0f}°）")
            elif dcphase_val < 90:
                judgment_parts.append(f"主导周期处于加速上升段，动能强劲（{dcphase_val:.0f}°）")
            elif dcphase_val < 120:
                judgment_parts.append(f"主导周期处于上升后期，动能减弱（{dcphase_val:.0f}°）")
            elif dcphase_val < 150:
                judgment_parts.append(f"主导周期接近阶段性顶部，谨慎追高（{dcphase_val:.0f}°）")
            elif dcphase_val < 180:
                judgment_parts.append(f"主导周期处于顶部区间，警惕回落风险（{dcphase_val:.0f}°）")
            elif dcphase_val < 210:
                judgment_parts.append(f"主导周期开始回调，顶部确认（{dcphase_val:.0f}°）")
            elif dcphase_val < 240:
                judgment_parts.append(f"主导周期处于下降初期，趋势转弱（{dcphase_val:.0f}°）")
            elif dcphase_val < 270:
                judgment_parts.append(f"主导周期处于加速下跌段，避险为主（{dcphase_val:.0f}°）")
            elif dcphase_val < 300:
                judgment_parts.append(f"主导周期处于深度调整期，耐心等待（{dcphase_val:.0f}°）")
            elif dcphase_val < 330:
                judgment_parts.append(f"主导周期接近底部区间，关注企稳信号（{dcphase_val:.0f}°）")
            else:
                judgment_parts.append(f"主导周期处于筑底阶段，为下轮上升蓄势（{dcphase_val:.0f}°）")
        elif main_trend == "bear":
            if dcphase_val < 30:
                judgment_parts.append(f"主导周期处于底部反弹期，技术性修复（{dcphase_val:.0f}°）")
            elif dcphase_val < 60:
                judgment_parts.append(f"主导周期处于反弹中段，但趋势仍弱（{dcphase_val:.0f}°）")
            elif dcphase_val < 90:
                judgment_parts.append(f"主导周期反弹接近尾声，警惕二次下探（{dcphase_val:.0f}°）")
            elif dcphase_val < 120:
                judgment_parts.append(f"主导周期重新转弱，下跌趋势延续（{dcphase_val:.0f}°）")
            elif dcphase_val < 150:
                judgment_parts.append(f"主导周期处于下降加速段，空头占优（{dcphase_val:.0f}°）")
            elif dcphase_val < 180:
                judgment_parts.append(f"主导周期处于深度下跌期，恐慌情绪浓厚（{dcphase_val:.0f}°）")
            elif dcphase_val < 210:
                judgment_parts.append(f"主导周期下跌动能减弱，寻找支撑（{dcphase_val:.0f}°）")
            elif dcphase_val < 240:
                judgment_parts.append(f"主导周期处于下跌后期，关注止跌信号（{dcphase_val:.0f}°）")
            elif dcphase_val < 270:
                judgment_parts.append(f"主导周期接近周期性底部，做好抄底准备（{dcphase_val:.0f}°）")
            elif dcphase_val < 300:
                judgment_parts.append(f"主导周期处于筑底阶段，积极信号增多（{dcphase_val:.0f}°）")
            elif dcphase_val < 330:
                judgment_parts.append(f"主导周期底部确认，反弹行情酝酿（{dcphase_val:.0f}°）")
            else:
                judgment_parts.append(f"主导周期蓄势待发，新一轮上升周期启动（{dcphase_val:.0f}°）")
        else:
            if dcphase_val < 30:
                judgment_parts.append(f"主导周期处于底部区间，蓄势待发（{dcphase_val:.0f}°）")
            elif dcphase_val < 60:
                judgment_parts.append(f"主导周期启动上升，初步确认趋势（{dcphase_val:.0f}°）")
            elif dcphase_val < 90:
                judgment_parts.append(f"主导周期处于上升初期，动能积累（{dcphase_val:.0f}°）")
            elif dcphase_val < 120:
                judgment_parts.append(f"主导周期处于上升中段，趋势向好（{dcphase_val:.0f}°）")
            elif dcphase_val < 150:
                judgment_parts.append(f"主导周期处于上升后期，关注高位风险（{dcphase_val:.0f}°）")
            elif dcphase_val < 180:
                judgment_parts.append(f"主导周期接近顶部，注意回调风险（{dcphase_val:.0f}°）")
            elif dcphase_val < 210:
                judgment_parts.append(f"主导周期开始调整，高位震荡为主（{dcphase_val:.0f}°）")
            elif dcphase_val < 240:
                judgment_parts.append(f"主导周期处于下降初期，谨慎操作（{dcphase_val:.0f}°）")
            elif dcphase_val < 270:
                judgment_parts.append(f"主导周期处于下降中期，空头占优（{dcphase_val:.0f}°）")
            elif dcphase_val < 300:
                judgment_parts.append(f"主导周期处于下降后期，寻找支撑（{dcphase_val:.0f}°）")
            elif dcphase_val < 330:
                judgment_parts.append(f"主导周期接近底部，关注反弹机会（{dcphase_val:.0f}°）")
            else:
                judgment_parts.append(f"主导周期处于底部区间，为上升做准备（{dcphase_val:.0f}°）")
    if trendmode:
        # 强趋势时不提示“震荡/无趋势”，仅在主趋势不强时提示
        if main_trend in ["bull", "bear"] and trend_strength == "强":
            if '趋势模式' in trendmode:
                judgment_parts.append("市场处于有趋势状态，顺势操作为主")
        else:
            if '趋势模式' in trendmode:
                judgment_parts.append("市场处于有趋势状态，顺势操作为主")
            elif '无趋势' in trendmode:
                judgment_parts.append("市场处于震荡/无趋势状态，谨慎追涨杀跌")
    
    # 添加超买超卖、放量缩量、背离、加速减速等特征信号
    if overbought_count >= 2:
        judgment_parts.append("多个指标显示超买，注意回调风险")
    if oversold_count >= 2:
        judgment_parts.append("多个指标显示超卖，可能反弹")
    if divergence_signals:
        judgment_parts.append(f"存在{'、'.join(divergence_signals)}，需警惕趋势反转")
    if 'KDJ' in signals and signals['KDJ'] in ['超买', '超卖']:
        judgment_parts.append(f"KDJ显示短期节奏：{signals['KDJ']}")
    if 'ROC拐点' in signals and signals['ROC拐点'] in ['加速', '减速']:
        judgment_parts.append(f"ROC显示{signals['ROC拐点']}趋势")
    if '成交量' in signals:
        if signals['成交量'] == '放量':
            judgment_parts.append("成交量放大，资金活跃")
        elif signals['成交量'] == '缩量':
            judgment_parts.append("成交量萎缩，观望情绪浓厚")
    if '布林带' in signals:
        if signals['布林带'] == '超买':
            judgment_parts.append("布林带上轨突破，短线或有回调")
        elif signals['布林带'] == '超卖':
            judgment_parts.append("布林带下轨跌破，短线或有反弹")
    if '威廉指标' in signals:
        if signals['威廉指标'] == '超买':
            judgment_parts.append("威廉指标超买，警惕顶部风险")
        elif signals['威廉指标'] == '超卖':
            judgment_parts.append("威廉指标超卖，关注反弹机会")
    if 'CCI' in signals:
        if signals['CCI'] == '超买':
            judgment_parts.append("CCI超买，短线风险加大")
        elif signals['CCI'] == '超卖':
            judgment_parts.append("CCI超卖，短线或有反弹")
    
    # 生成详细的文字总结
    if patterns and levels and pattern_meanings:
        detailed_summary = generate_detailed_summary(signals, patterns, levels, pattern_meanings)
        return "；".join(judgment_parts), detailed_summary
    
    return "；".join(judgment_parts), ""


def generate_detailed_summary(signals, patterns, levels, pattern_meanings):
    """生成详细分析总结（分段结构化）"""
    summary_parts = []

    # 1. K线形态分析
    pattern_signals = [p for p, v in patterns.items() if v != 0]
    kline_section = "【K线形态分析】"
    if pattern_signals:
        bullish_patterns = [p for p in pattern_signals if patterns[p] > 0]
        bearish_patterns = [p for p in pattern_signals if patterns[p] < 0]
        # 兼容新分法：看涨/看跌十字星
        if '十字星' in bullish_patterns:
            bullish_patterns = [p if p != '十字星' else '看涨十字星' for p in bullish_patterns]
        if '十字星' in bearish_patterns:
            bearish_patterns = [p if p != '十字星' else '看跌十字星' for p in bearish_patterns]
        if '看涨十字星' in pattern_signals and '看涨十字星' not in bullish_patterns:
            bullish_patterns.append('看涨十字星')
        if '看跌十字星' in pattern_signals and '看跌十字星' not in bearish_patterns:
            bearish_patterns.append('看跌十字星')
        if bullish_patterns:
            kline_section += f" 检测到看涨形态：{', '.join(bullish_patterns)}。"
        if bearish_patterns:
            kline_section += f" 检测到看跌形态：{', '.join(bearish_patterns)}。"
    else:
        kline_section += " 当前无明显K线反转形态。"
    summary_parts.append(kline_section)

    # 2. 主导周期解读
    cycle_section = "【主导周期解读】"
    dcperiod = signals.get('HT_DCPERIOD', '')
    dcphase = signals.get('HT_DCPHASE', '')
    trendmode = signals.get('HT_TRENDMODE', '')
    if dcperiod:
        cycle_section += f" 长度：{dcperiod}；"
    if dcphase:
        cycle_section += f" 相位：{dcphase}；"
    if trendmode:
        cycle_section += f" 趋势模式：{trendmode}。"
    if cycle_section != "【主导周期解读】":
        summary_parts.append(cycle_section)

    # 3. 技术指标信号
    tech_section = "【技术指标分析】"
    if 'MACD' in signals:
        tech_section += f" MACD：{signals['MACD']}；"
    if 'RSI' in signals:
        tech_section += f" RSI：{signals['RSI']}；"
    if 'OBV能量' in signals:
        tech_section += f" OBV：{signals['OBV能量']}；"
    if 'ADX趋势强度' in signals:
        tech_section += f" ADX：{signals['ADX趋势强度']}；"
    if 'KDJ' in signals:
        tech_section += f" KDJ：{signals['KDJ']}；"
    if 'ROC拐点' in signals:
        tech_section += f" ROC拐点：{signals['ROC拐点']}；"
    if '成交量' in signals:
        tech_section += f" 成交量：{signals['成交量']}；"
    if '布林带' in signals:
        tech_section += f" 布林带：{signals['布林带']}；"
    if '威廉指标' in signals:
        tech_section += f" 威廉：{signals['威廉指标']}；"
    if 'CCI' in signals:
        tech_section += f" CCI：{signals['CCI']}；"
    if tech_section != "【技术指标分析】":
        summary_parts.append(tech_section)

    # 4. 支撑阻力位分析
    sr_section = "【支撑阻力分析】"
    if levels and '支撑位详情' in levels and '阻力位详情' in levels:
        support_detail = levels['支撑位详情']
        resistance_detail = levels['阻力位详情']
        if support_detail and resistance_detail:
            sr_section += f" 当前价格接近上方阻力位${resistance_detail.get('价格', 0):.2f}，若放量突破，有望测试更高目标位${resistance_detail.get('价格', 0):.2f}；若受阻回落，需关注${support_detail.get('价格', 0):.2f}附近支撑的有效性。"
    if sr_section != "【支撑阻力分析】":
        summary_parts.append(sr_section)

    # 5. 风险提示
    risk_section = "【风险提示】"
    risk_warnings = []
    if any('背离' in signal for signal in signals.values()):
        risk_warnings.append("存在技术指标背离")
    if any('超买' in signal for signal in signals.values()):
        risk_warnings.append("多个指标显示超买")
    if any('超卖' in signal for signal in signals.values()):
        risk_warnings.append("多个指标显示超卖")
    if risk_warnings:
        risk_section += "，".join(risk_warnings) + "，需警惕趋势反转风险。"
        summary_parts.append(risk_section)

    # 6. 总结性语句
    summary_parts.append("整体动能中性，均线系统尚未完全形成共振，短期趋势方向仍有分歧。")

    return "\n".join(summary_parts) 