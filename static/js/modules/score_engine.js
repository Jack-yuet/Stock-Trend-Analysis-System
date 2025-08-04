/**
 * 股票评分引擎
 * 重构后的评分系统，基于标准化信号和连续评分
 */

const ScoreEngine = {
    
    /**
     * 计算最终评分
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含最终评分和详细分解的对象
     */
    calculateFinalScore: function(analysisResult) {
        const result = {
            finalScore: 0,
            breakdown: {
                trendScore: 0,
                technicalScore: 0,
                patternScore: 0,
                marketEnvironmentScore: 0,
                trendPositionScore: 0,
                consistencyBonus: 0,
                volumeModifier: 1.0
            },
            details: {
                trendTSI: 0,
                technicalSignals: [],
                patternSignals: [],
                marketEnvironment: {},
                trendPosition: {},
                volumeRatio: 1.0
            }
        };
        
        // 1. 综合趋势判断（权重33%，从35%调整）
        result.breakdown.trendScore = this.calculateTrendScore(analysisResult) * 0.825; // 33/40
        result.details.trendTSI = result.breakdown.trendScore / 33;
        
        // 2. 技术指标信号（权重28%，从30%调整）
        const technicalResult = this.calculateTechnicalScore(analysisResult);
        result.breakdown.technicalScore = technicalResult.baseScore * 0.8; // 28/35
        result.breakdown.consistencyBonus = technicalResult.consistencyBonus * 0.8;
        result.details.technicalSignals = technicalResult.signals;
        
        // 3. K线形态信号（权重18%，从20%调整）
        const patternResult = this.calculatePatternScore(analysisResult);
        result.breakdown.patternScore = patternResult.score * 0.72; // 18/25
        result.details.patternSignals = patternResult.signals;
        
        // 4. 市场环境因子（权重9%，从10%调整）
        const marketResult = this.calculateMarketEnvironmentScore(analysisResult);
        result.breakdown.marketEnvironmentScore = marketResult.score * 0.9; // 9/10
        result.details.marketEnvironment = marketResult.details;
        
        // 5. 趋势位置评分（权重7%，新增）
        const positionResult = this.calculateTrendPositionScore(analysisResult);
        result.breakdown.trendPositionScore = positionResult.score;
        result.details.trendPosition = positionResult.details;
        
        // 6. 成交量修正（权重5%，降低影响）
        const volumeResult = this.calculateVolumeModifier(analysisResult);
        result.breakdown.volumeModifier = 1 + (volumeResult.modifier - 1) * 0.2; // 降低成交量影响
        result.details.volumeRatio = volumeResult.ratio;
        
        // 7. 计算最终得分
        result.finalScore = Math.max(0, 
            result.breakdown.trendScore + 
            result.breakdown.technicalScore + 
            result.breakdown.consistencyBonus + 
            result.breakdown.patternScore +
            result.breakdown.marketEnvironmentScore +
            result.breakdown.trendPositionScore
        );
        
        // 应用成交量修正
        result.finalScore = result.finalScore * result.breakdown.volumeModifier;
        
        // 标准化到0-10分范围：将得分除以10
        result.finalScore = result.finalScore / 10;
        
        // 限制在0-10分范围内
        result.finalScore = Math.max(0, Math.min(10, result.finalScore));
        
        // 保留一位小数
        result.finalScore = Math.round(result.finalScore * 10) / 10;
        
        return result;
    },
    
    /**
     * 计算趋势强度指数（TSI）- 更加精细化
     * @param {Object} analysisResult - 分析结果
     * @returns {number} 趋势得分（0-25分）
     */
    calculateTrendScore: function(analysisResult) {
        const signals = this.extractSignalsFromAPI(analysisResult);
        // 短期趋势（MA5/MA10/MA20斜率、短线金叉死叉，权重30%）
        let shortTerm = 0;
        let shortCount = 0;
        // MA5vsMA10
        if (signals['MA5'] && signals['MA10']) {
            shortTerm += signals['MA5'] > signals['MA10'] ? 0.8 : -0.8;
            shortCount++;
        }
        // MA10vsMA20
        if (signals['MA10'] && signals['MA20']) {
            shortTerm += signals['MA10'] > signals['MA20'] ? 0.8 : -0.8;
            shortCount++;
        }
        // MA5vsMA20
        if (signals['MA5vsMA20']) {
            shortTerm += this.calculateMASlope(signals, 'MA5vsMA20');
            shortCount++;
        }
        // 金叉死叉（如有）
        if (signals['金叉死叉']) {
            if (signals['金叉死叉'].includes('金叉')) shortTerm += 1.0;
            else if (signals['金叉死叉'].includes('死叉')) shortTerm -= 1.0;
            shortCount++;
        }
        shortTerm = shortCount > 0 ? shortTerm / shortCount : 0;

        // 中长期趋势（MA20/MA50/MA120斜率、长期均线排列，权重30%）
        let midLongTerm = 0;
        let midLongCount = 0;
        // MA20vsMA50
        if (signals['MA20vsMA50']) {
            midLongTerm += this.calculateMASlope(signals, 'MA20vsMA50');
            midLongCount++;
        }
        // MA50vsMA120
        if (signals['MA50'] && signals['MA120']) {
            midLongTerm += signals['MA50'] > signals['MA120'] ? 0.8 : -0.8;
            midLongCount++;
        }
        // 长期均线多头/空头排列
        if (signals['MA排列']) {
            if (signals['MA排列'].includes('多头')) midLongTerm += 1.0;
            else if (signals['MA排列'].includes('空头')) midLongTerm -= 1.0;
            midLongCount++;
        }
        midLongTerm = midLongCount > 0 ? midLongTerm / midLongCount : 0;

        // 趋势强度（ADX、主导周期趋势模式，权重20%）
        let strength = 0;
        let strengthCount = 0;
        // ADX
        strength += this.calculateADXStrength(signals);
        strengthCount++;
        // 主导周期趋势模式
        if (signals['HT_TRENDMODE']) {
            if (signals['HT_TRENDMODE'].includes('趋势模式')) strength += 1.0;
            else if (signals['HT_TRENDMODE'].includes('无趋势')) strength -= 1.0;
            strengthCount++;
        }
        strength = strengthCount > 0 ? strength / strengthCount : 0;

        // 趋势一致性（多周期共振、均线多头/空头排列，权重20%）
        let consistency = 0;
        // 多周期共振（短中长期方向一致）
        if ((shortTerm > 0 && midLongTerm > 0) || (shortTerm < 0 && midLongTerm < 0)) {
            consistency = 1.0;
        } else if (shortTerm === 0 && midLongTerm === 0) {
            consistency = 0.5;
        } else {
            consistency = 0;
        }
        // 均线多头/空头排列已在midLongTerm体现，这里不重复加分

        // 加权求和
        let tsi = 0.3 * shortTerm + 0.3 * midLongTerm + 0.2 * strength + 0.2 * consistency;
        tsi = Math.max(-1, Math.min(1, tsi));
        return tsi * 25;
    },
    
    /**
     * 计算移动平均线斜率
     * @param {Object} signals - 技术指标信号
     * @param {string} signalKey - 信号键名
     * @returns {number} 标准化斜率值 [-1, 1]
     */
    calculateMASlope: function(signals, signalKey) {
        const signal = signals[signalKey];
        if (!signal) return 0;
        
        if (signal.includes('看涨')) {
            return 0.8; // 看涨趋势
        } else if (signal.includes('看跌')) {
            return -0.8; // 看跌趋势
        }
        return 0; // 中性
    },
    
    /**
     * 计算ADX趋势强度
     * @param {Object} signals - 技术指标信号
     * @returns {number} 标准化强度值 [-1, 1]
     */
    calculateADXStrength: function(signals) {
        const adxSignal = signals['ADX趋势强度'];
        if (!adxSignal) return 0;
        
        if (adxSignal.includes('强趋势')) {
            return 1.0;
        } else if (adxSignal.includes('中等趋势')) {
            return 0.5;
        } else if (adxSignal.includes('弱趋势')) {
            return 0.2;
        }
        return 0;
    },
    
    /**
     * 计算技术指标得分
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含基础得分和一致性修正的对象
     */
    calculateTechnicalScore: function(analysisResult) {
        // 适配API返回的数据结构
        const signals = this.extractSignalsFromAPI(analysisResult);
        const result = {
            baseScore: 0,
            consistencyBonus: 0,
            signals: []
        };
        
        // 核心指标列表
        const coreIndicators = ['MACD', 'RSI', 'KDJ', '布林带', 'OBV能量', '动量', '变化率'];
        let bullishCount = 0;
        let bearishCount = 0;
        let totalSignals = 0;
        
        for (const indicator of coreIndicators) {
            const signal = signals[indicator];
            if (!signal) continue;
            
            const signalStrength = this.calculateSignalStrength(indicator, signal);
            result.signals.push({
                indicator: indicator,
                signal: signal,
                strength: signalStrength
            });
            
            if (signalStrength > 0) {
                bullishCount++;
            } else if (signalStrength < 0) {
                bearishCount++;
            }
            totalSignals++;
        }
        
        // 计算平均信号强度
        if (result.signals.length > 0) {
            const avgStrength = result.signals.reduce((sum, s) => sum + s.strength, 0) / result.signals.length;
            result.baseScore = avgStrength * 35; // 权重35%
        }
        
        // 一致性修正
        if (totalSignals > 0) {
            const maxDirectionalCount = Math.max(bullishCount, bearishCount);
            if (maxDirectionalCount >= 4) {
                const consistencyRatio = maxDirectionalCount / totalSignals;
                result.consistencyBonus = (consistencyRatio - 0.5) * 5;
            }
        }
        
        return result;
    },
    
    /**
     * 计算单个指标信号强度
     * @param {string} indicator - 指标名称
     * @param {string} signal - 信号文本
     * @returns {number} 信号强度 [-1, 1]
     */
    calculateSignalStrength: function(indicator, signal) {
        const signalText = signal.toLowerCase();
        
        // 强烈看涨信号
        if (signalText.includes('强烈看涨') || 
            signalText.includes('共振看涨') || 
            signalText.includes('金叉') ||
            signalText.includes('超卖')) {
            return 0.8;
        }
        // 看涨信号
        else if (signalText.includes('看涨') || 
                 signalText.includes('加速')) {
            return 0.6;
        }
        // 强烈看跌信号
        else if (signalText.includes('强烈看跌') || 
                 signalText.includes('共振看跌') || 
                 signalText.includes('死叉') ||
                 signalText.includes('超买')) {
            return -0.8;
        }
        // 看跌信号
        else if (signalText.includes('看跌') || 
                 signalText.includes('减速')) {
            return -0.6;
        }
        // 中性信号
        else if (signalText.includes('中性') || 
                 signalText.includes('正常')) {
            return 0;
        }
        
        return 0;
    },
    
    /**
     * 计算K线形态得分
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含形态得分和信号列表的对象
     */
    calculatePatternScore: function(analysisResult) {
        // 适配API返回的数据结构
        const patterns = this.extractPatternsFromAPI(analysisResult);
        const result = {
            score: 0,
            signals: []
        };
        // 形态分值表
        const patternScoreMap = {
            // 看涨
            '三白兵': 1.0,
            '启明星': 1.0,
            '上升三法': 0.9,
            '看涨吞没': 0.8,
            '倒锤子线': 0.7,
            '看涨十字星': 0.6,
            '刺穿线': 0.5,
            // 看跌
            '三乌鸦': -1.0,
            '黄昏星': -1.0,
            '下降三法': -0.9,
            '跌破支撑长阴线': -0.9,
            '看跌吞没': -0.9,
            '乌云盖顶': -0.8,
            '流星线': -0.8,
            '看跌十字星': -0.7,
            '上吊线': -0.6
        };
        let total = 0;
        let count = 0;
        for (const pattern of patterns) {
            let baseScore = 0;
            if (patternScoreMap.hasOwnProperty(pattern)) {
                baseScore = patternScoreMap[pattern];
            }
            // 兼容ScoreDetails，补充finalScore和volumeModifier字段
            result.signals.push({
                pattern: pattern,
                baseScore: baseScore,
                finalScore: baseScore, // 形态分不再有volume修正，直接等于baseScore
                volumeModifier: 1.0
            });
            total += baseScore;
            count++;
        }
        // 取平均值再乘以权重25
        result.score = count > 0 ? (total / count) * 25 : 0;
        return result;
    },
    
    /**
     * 计算单个形态得分
     * @param {string} pattern - 形态名称
     * @returns {Object} 包含基础得分和成交量修正的对象
     */
    calculateSinglePatternScore: function(pattern) {
        const patternText = pattern.toLowerCase();
        let baseScore = 0;
        let volumeModifier = 1.0;
        
        // 多根组合看涨形态
        if (patternText.includes('启明星') ||
            patternText.includes('吞没') ||
            patternText.includes('三白兵') ||
            patternText.includes('刺穿线')) {
            baseScore = 1.0;
            volumeModifier = 1.3; // 多根形态对成交量更敏感
        }
        // 单根看涨形态
        else if (patternText.includes('锤子') ||
                 patternText.includes('十字星') ||
                 patternText.includes('流星')) {
            baseScore = 0.5;
            volumeModifier = 1.2;
        }
        // 多根组合看跌形态
        else if (patternText.includes('黄昏星') ||
                 patternText.includes('三乌鸦') ||
                 patternText.includes('乌云盖顶')) {
            baseScore = -1.0;
            volumeModifier = 1.3;
        }
        // 单根看跌形态
        else if (patternText.includes('上吊线') ||
                 patternText.includes('射击之星')) {
            baseScore = -0.5;
            volumeModifier = 1.2;
        }
        
        return {
            baseScore: baseScore,
            volumeModifier: volumeModifier,
            score: baseScore * volumeModifier
        };
    },
    
    /**
     * 计算成交量修正系数
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含修正系数和成交量比率的对象
     */
    calculateVolumeModifier: function(analysisResult) {
        // 适配API返回的数据结构
        const signals = this.extractSignalsFromAPI(analysisResult);
        const volumeSignal = signals['成交量'];
        
        if (!volumeSignal) {
            return { modifier: 1.0, ratio: 1.0 };
        }
        
        let volumeRatio = 1.0;
        const signalText = volumeSignal.toLowerCase();
        
        if (signalText.includes('放量')) {
            volumeRatio = 1.5; // 放量
        } else if (signalText.includes('缩量')) {
            volumeRatio = 0.5; // 缩量
        }
        
        // 计算成交量修正系数：min(1.3, max(0.7, 1±(当前成交量/20日平均成交量 - 1)))
        const modifier = Math.min(1.3, Math.max(0.7, 1 + (volumeRatio - 1) * 0.3));
        
        return {
            modifier: modifier,
            ratio: volumeRatio
        };
    },
    
    /**
     * 计算市场环境得分
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含市场环境得分和详情的对象
     */
    calculateMarketEnvironmentScore: function(analysisResult) {
        const result = {
            score: 0,
            details: {
                factor: 0,
                regime: 'neutral',
                indices: {}
            }
        };
        
        // 从API响应中提取市场环境数据
        const marketEnv = analysisResult.market_environment || {};
        if (!marketEnv || typeof marketEnv !== 'object') {
            return result;
        }
        
        result.details.factor = marketEnv.factor || 0;
        result.details.regime = marketEnv.regime || 'neutral';
        result.details.indices = marketEnv.details || {};
        
        // 计算市场环境得分
        const marketFactor = result.details.factor; // [-1, 1]
        
        // 根据市场环境调整个股评分
        if (result.details.regime === 'bullish') {
            // 牛市环境：正面加分更多，负面减分较少
            result.score = marketFactor > 0 ? marketFactor * 10 : marketFactor * 5;
        } else if (result.details.regime === 'bearish') {
            // 熊市环境：负面减分更多，正面加分较少
            result.score = marketFactor < 0 ? marketFactor * 10 : marketFactor * 5;
        } else {
            // 中性市场：均衡处理
            result.score = marketFactor * 7;
        }
        
        // 限制在[-10, 10]范围内
        result.score = Math.max(-10, Math.min(10, result.score));
        
        return result;
    },
    
    /**
     * 计算趋势位置得分
     * @param {Object} analysisResult - 分析结果
     * @returns {Object} 包含趋势位置得分和详情的对象
     */
    calculateTrendPositionScore: function(analysisResult) {
        const result = {
            score: 0,
            details: {
                phase: null,
                period: null,
                position: 'unknown',
                score_factor: 0
            }
        };
        
        const signals = this.extractSignalsFromAPI(analysisResult);
        
        // 提取HT_DCPHASE和HT_DCPERIOD信息
        const dcphase = signals['HT_DCPHASE'];
        const dcperiod = signals['HT_DCPERIOD'];
        
        let dcphase_val = null;
        let dcperiod_val = null;
        
        if (dcphase && dcphase.includes('主导相位:')) {
            try {
                dcphase_val = parseFloat(dcphase.split(':')[1]);
                result.details.phase = dcphase_val;
            } catch (e) {
                // 解析失败，忽略
            }
        }
        
        if (dcperiod && dcperiod.includes('主导周期:')) {
            try {
                dcperiod_val = parseFloat(dcperiod.split(':')[1]);
                result.details.period = dcperiod_val;
            } catch (e) {
                // 解析失败，忽略
            }
        }
        
        // 如果无法获取相位信息，返回中性得分
        if (dcphase_val === null) {
            return result;
        }
        
        // 根据相位计算位置得分
        let positionScore = 0;
        let position = 'unknown';
        
        if (dcphase_val < 30) {
            position = '底部启动';
            positionScore = 0.8; // 高分，买点
        } else if (dcphase_val < 60) {
            position = '初升段';
            positionScore = 0.9; // 最高分，最佳买点
        } else if (dcphase_val < 90) {
            position = '加速上升';
            positionScore = 0.7; // 较高分，追涨需谨慎
        } else if (dcphase_val < 120) {
            position = '上升后期';
            positionScore = 0.5; // 中等正分，警惕
        } else if (dcphase_val < 150) {
            position = '接近顶部';
            positionScore = 0.3; // 小正分，风险增加
        } else if (dcphase_val < 180) {
            position = '顶部区间';
            positionScore = 0.1; // 很小正分，高风险
        } else if (dcphase_val < 210) {
            position = '开始回调';
            positionScore = -0.7; // 负分，卖点
        } else if (dcphase_val < 240) {
            position = '下降初期';
            positionScore = -0.8; // 大负分
        } else if (dcphase_val < 270) {
            position = '加速下跌';
            positionScore = -0.9; // 最大负分
        } else if (dcphase_val < 300) {
            position = '深度调整';
            positionScore = -0.6; // 中等负分，开始关注
        } else if (dcphase_val < 330) {
            position = '接近底部';
            positionScore = -0.3; // 小负分，关注买点
        } else {
            position = '筑底阶段';
            positionScore = -0.1; // 很小负分，布局时机
        }
        
        result.details.position = position;
        result.details.score_factor = positionScore;
        
        // 计算最终得分：7分权重
        result.score = positionScore * 7;
        
        return result;
    },
    
    /**
     * 获取评分等级
     * @param {number} score - 最终得分
     * @returns {string} 评分等级
     */
    getScoreLevel: function(score) {
        if (score >= 6.0) return 'excellent';
        if (score >= 4.5) return 'good';
        if (score >= 3.0) return 'average';
        if (score >= 1.5) return 'poor';
        return 'very-poor';
    },
    
    /**
     * 从API返回的数据中提取技术指标信号
     * @param {Object} analysisResult - API返回的分析结果
     * @returns {Object} 技术指标信号对象
     */
    extractSignalsFromAPI: function(analysisResult) {
        const signals = {};
        
        // 处理API返回的technical_indicators数组格式
        if (analysisResult.technical_indicators && Array.isArray(analysisResult.technical_indicators)) {
            for (const indicator of analysisResult.technical_indicators) {
                if (indicator.indicator && indicator.signal) {
                    signals[indicator.indicator] = indicator.signal;
                }
            }
        }
        
        // 如果API返回的是原始的技术指标信号对象格式，也支持
        if (analysisResult.技术指标信号 && typeof analysisResult.技术指标信号 === 'object') {
            Object.assign(signals, analysisResult.技术指标信号);
        }
        
        return signals;
    },
    
    /**
     * 从API返回的数据中提取K线形态
     * @param {Object} analysisResult - API返回的分析结果
     * @returns {Array} K线形态数组
     */
    extractPatternsFromAPI: function(analysisResult) {
        const patterns = [];
        
        // 处理API返回的candlestick_patterns数组格式
        if (analysisResult.candlestick_patterns && Array.isArray(analysisResult.candlestick_patterns)) {
            for (const pattern of analysisResult.candlestick_patterns) {
                if (pattern.pattern && pattern.status) {
                    // 只包含有效的形态
                    if (!pattern.status.includes('未检测到明显形态') && 
                        !pattern.status.includes('形态不成立') &&
                        !pattern.status.includes('形态弱')) {
                        patterns.push(pattern.pattern);
                    }
                }
            }
        }
        
        // 如果API返回的是原始的K线形态对象格式，也支持
        if (analysisResult.K线形态 && typeof analysisResult.K线形态 === 'object') {
            for (const [pattern, value] of Object.entries(analysisResult.K线形态)) {
                if (value !== 0) {
                    patterns.push(pattern);
                }
            }
        }
        
        return patterns;
    },
    
    /**
     * 获取信号类型 - 基于新评分系统
     * @param {number} score - 最终得分
     * @returns {string} 信号类型
     */
    getSignalType: function(score) {
        if (score >= 4.5) return 'buy';
        if (score < 1.5) return 'sell';
        return 'neutral';
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScoreEngine;
} 