"""
支撑阻力位分析模块
包含支撑阻力位的计算和分析函数
"""

def calculate_support_resistance(df):
    """计算支撑阻力位"""
    try:
        # 获取价格数据
        highs = df['High'].values
        lows = df['Low'].values
        closes = df['Close'].values
        
        # 寻找局部最高点和最低点
        def find_peaks(data, window=5):
            peaks = []
            for i in range(window, len(data) - window):
                if all(data[i] >= data[j] for j in range(i - window, i)) and \
                   all(data[i] >= data[j] for j in range(i + 1, i + window + 1)):
                    peaks.append(i)
            return peaks
        
        def find_troughs(data, window=5):
            troughs = []
            for i in range(window, len(data) - window):
                if all(data[i] <= data[j] for j in range(i - window, i)) and \
                   all(data[i] <= data[j] for j in range(i + 1, i + window + 1)):
                    troughs.append(i)
            return troughs
        
        # 寻找阻力位（局部最高点）
        resistance_peaks = find_peaks(highs)
        resistance_levels = [highs[i] for i in resistance_peaks]
        
        # 寻找支撑位（局部最低点）
        support_troughs = find_troughs(lows)
        support_levels = [lows[i] for i in support_troughs]
        
        # 合并相近的支撑阻力位
        def merge_levels(levels, tolerance=0.02):
            if not levels:
                return []
            
            merged = []
            levels = sorted(levels)
            
            current_group = [levels[0]]
            for level in levels[1:]:
                if abs(level - current_group[-1]) / current_group[-1] <= tolerance:
                    current_group.append(level)
                else:
                    merged.append(sum(current_group) / len(current_group))
                    current_group = [level]
            
            merged.append(sum(current_group) / len(current_group))
            return merged
        
        resistance_levels = merge_levels(resistance_levels)
        support_levels = merge_levels(support_levels)
        
        # 计算每个支撑阻力位的强度（被触及次数）
        def calculate_strength(levels, data, is_high=True):
            strength_data = []
            for level in levels:
                touches = 0
                for price in data:
                    if is_high:
                        if abs(price - level) / level <= 0.01:  # 1%容差
                            touches += 1
                    else:
                        if abs(price - level) / level <= 0.01:  # 1%容差
                            touches += 1
                
                strength_data.append({
                    'price': level,
                    'touches': touches,
                    'strength': '强' if touches >= 3 else '中' if touches >= 2 else '弱'
                })
            
            return strength_data
        
        resistance_strength = calculate_strength(resistance_levels, highs, True)
        support_strength = calculate_strength(support_levels, lows, False)
        
        # 计算当前价格到各支撑阻力位的距离
        current_price = closes[-1]
        
        def calculate_distance(level_price):
            return f"{((current_price - level_price) / level_price * 100):.2f}%"
        
        # 格式化支撑位数据
        support_data = []
        for item in support_strength:
            support_data.append({
                '价格': item['price'],
                '强度': item['strength'],
                '触碰次数': item['touches'],
                '距离': calculate_distance(item['price'])
            })
        
        # 格式化阻力位数据
        resistance_data = []
        for item in resistance_strength:
            resistance_data.append({
                '价格': item['price'],
                '强度': item['strength'],
                '触碰次数': item['touches'],
                '距离': calculate_distance(item['price'])
            })
        
        # 找到最近的支撑阻力位
        def find_nearest_level(levels, current_price, is_support=True):
            if not levels:
                return None
            
            nearest = min(levels, key=lambda x: abs(x['价格'] - current_price))
            if is_support and nearest['价格'] < current_price:
                return nearest
            elif not is_support and nearest['价格'] > current_price:
                return nearest
            return None
        
        nearest_support = find_nearest_level(support_data, current_price, True)
        nearest_resistance = find_nearest_level(resistance_data, current_price, False)
        
        # 检测突破状态
        def detect_breakout(levels, current_price, is_support=True):
            if not levels:
                return None
            
            for level in levels:
                if is_support:
                    if current_price < level['价格']:
                        return {
                            'type': '真突破',
                            'breakout_price': level['价格']
                        }
                else:
                    if current_price > level['价格']:
                        return {
                            'type': '真突破',
                            'breakout_price': level['价格']
                        }
            return None
        
        support_breakout = detect_breakout(support_data, current_price, True)
        resistance_breakout = detect_breakout(resistance_data, current_price, False)
        
        # 找到下一个支撑阻力位
        def find_next_level(levels, current_price, is_support=True):
            if not levels:
                return None
            
            if is_support:
                # 寻找低于当前价格的支撑位
                valid_levels = [level for level in levels if level['价格'] < current_price]
                if valid_levels:
                    return max(valid_levels, key=lambda x: x['价格'])
            else:
                # 寻找高于当前价格的阻力位
                valid_levels = [level for level in levels if level['价格'] > current_price]
                if valid_levels:
                    return min(valid_levels, key=lambda x: x['价格'])
            
            return None
        
        next_support = find_next_level(support_data, current_price, True)
        next_resistance = find_next_level(resistance_data, current_price, False)
        
        return {
            '所有支撑位': support_data,
            '所有阻力位': resistance_data,
            '支撑位详情': {
                '价格': nearest_support['价格'] if nearest_support else 0,
                '强度': nearest_support['强度'] if nearest_support else '',
                '触碰次数': nearest_support['触碰次数'] if nearest_support else 0,
                '当前距离': nearest_support['距离'] if nearest_support else '',
                '突破状态': support_breakout,
                '下一个支撑': next_support
            } if nearest_support else {},
            '阻力位详情': {
                '价格': nearest_resistance['价格'] if nearest_resistance else 0,
                '强度': nearest_resistance['强度'] if nearest_resistance else '',
                '触碰次数': nearest_resistance['触碰次数'] if nearest_resistance else 0,
                '当前距离': nearest_resistance['距离'] if nearest_resistance else '',
                '突破状态': resistance_breakout,
                '下一个阻力': next_resistance
            } if nearest_resistance else {}
        }
        
    except Exception as e:
        print(f"计算支撑阻力位失败: {e}")
        return {
            '所有支撑位': [],
            '所有阻力位': [],
            '支撑位详情': {},
            '阻力位详情': {}
        } 