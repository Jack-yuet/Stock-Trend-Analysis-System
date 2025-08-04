/**
 * 评分详情显示模块
 * 展示重构后评分的详细分解
 */

const ScoreDetails = {
    
    /**
     * 显示评分详情模态框
     * @param {Object} scoreResult - 评分结果对象
     * @param {string} stockCode - 股票代码
     * @param {string} stockName - 股票名称（可选）
     */
    showScoreDetails: function(scoreResult, stockCode, stockName) {
        // 移除已存在的模态框
        $('#scoreDetailsModal').remove();
        
        const modal = this.createScoreDetailsModal(scoreResult, stockCode, stockName);
        $('body').append(modal);
        
        // 显示模态框
        $('#scoreDetailsModal').show();
        
        // 绑定关闭事件
        $('#scoreDetailsModal .close, #scoreDetailsModal .btn-secondary').click(function() {
            $('#scoreDetailsModal').hide();
        });
        
        // 点击背景关闭
        $('#scoreDetailsModal').click(function(e) {
            if (e.target === this) {
                $(this).hide();
            }
        });
        
        // ESC键关闭
        $(document).keydown(function(e) {
            if (e.keyCode === 27 && $('#scoreDetailsModal').is(':visible')) {
                $('#scoreDetailsModal').hide();
            }
        });
    },
    
    /**
     * 创建评分详情模态框
     * @param {Object} scoreResult - 评分结果
     * @param {string} stockCode - 股票代码
     * @param {string} stockName - 股票名称（可选）
     * @returns {string} 模态框HTML
     */
    createScoreDetailsModal: function(scoreResult, stockCode, stockName) {
        const finalScore = scoreResult.finalScore || scoreResult;
        const breakdown = scoreResult.breakdown || {};
        const details = scoreResult.details || {};
        
        // 获取股票名称，优先使用传入的stockName参数
        let displayStockName = stockName || stockCode;
        if (!stockName) {
            // 如果没有传入stockName，则尝试从stockInfoMap获取
            if (typeof stockInfoMap !== 'undefined' && stockInfoMap[stockCode] && stockInfoMap[stockCode].name) {
                displayStockName = stockInfoMap[stockCode].name;
            }
        }
        
        return `
            <div class="score-modal" id="scoreDetailsModal" style="display: none;">
                <div class="score-modal-content">
                    <div class="score-modal-header">
                        <h5 class="score-modal-title">评分详情 - ${displayStockName} - ${stockCode}</h5>
                        <button type="button" class="close">&times;</button>
                    </div>
                    <div class="score-modal-body">
                        ${this.createScoreOverview(finalScore)}
                        ${this.createScoreBreakdown(breakdown, details)}
                        ${this.createTechnicalDetails(details)}
                        ${this.createPatternDetails(details)}
                        ${this.createVolumeDetails(details)}
                    </div>
                    <div class="score-modal-footer">
                        <button type="button" class="btn-secondary">关闭</button>
                    </div>
                </div>
            </div>
        `;
    },
    
    /**
     * 创建评分概览
     * @param {number} finalScore - 最终得分
     * @returns {string} HTML
     */
    createScoreOverview: function(finalScore) {
        // 确保finalScore是数字并格式化显示
        finalScore = parseFloat(finalScore) || 0;
        const formattedScore = finalScore.toFixed(1);
        
        const level = this.getScoreLevel(finalScore);
        const levelText = this.getScoreLevelText(level);
        const signalType = this.getSignalType(finalScore);
        const signalText = this.getSignalTypeText(signalType);
        
        return `
            <div class="score-overview">
                <div class="score-overview-row">
                    <div class="score-overview-col">
                        <div class="score-card ${level}">
                            <h3>综合评分</h3>
                            <div class="score-value">${formattedScore}</div>
                            <div class="score-level">${levelText}</div>
                            <div class="signal-info">
                                <div class="signal-label">信号类型</div>
                                <div class="signal-value ${signalType}">${signalText}</div>
                                <div class="signal-description">${this.getSignalDescription(signalType)}</div>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },
    
    /**
     * 创建评分分解
     * @param {Object} breakdown - 评分分解
     * @param {Object} details - 详细信息
     * @returns {string} HTML
     */
    createScoreBreakdown: function(breakdown, details) {
        const trendScore = breakdown.trendScore || 0;
        const technicalScore = breakdown.technicalScore || 0;
        const consistencyBonus = breakdown.consistencyBonus || 0;
        const patternScore = breakdown.patternScore || 0;
        const marketEnvironmentScore = breakdown.marketEnvironmentScore || 0;
        const trendPositionScore = breakdown.trendPositionScore || 0;
        const volumeModifier = breakdown.volumeModifier || 1.0;
        
        const totalBeforeVolume = trendScore + technicalScore + consistencyBonus + patternScore + marketEnvironmentScore + trendPositionScore;
        const finalScore = totalBeforeVolume * volumeModifier;
        
        return `
            <div class="score-breakdown">
                <h4>评分分解</h4>
                <div class="breakdown-item">
                    <div class="breakdown-label">趋势判断 (33%)</div>
                    <div class="breakdown-value ${this.getScoreColor(trendScore)}">${trendScore.toFixed(1)}</div>
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">技术指标 (28%)</div>
                    <div class="breakdown-value ${this.getScoreColor(technicalScore)}">${technicalScore.toFixed(1)}</div>
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">一致性修正</div>
                    <div class="breakdown-value ${this.getScoreColor(consistencyBonus)}">${consistencyBonus.toFixed(1)}</div>
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">K线形态 (18%)</div>
                    <div class="breakdown-value ${this.getScoreColor(patternScore)}">${patternScore.toFixed(1)}</div>
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">市场环境 (9%)</div>
                    <div class="breakdown-value ${this.getScoreColor(marketEnvironmentScore)}">${marketEnvironmentScore.toFixed(1)}</div>
                    ${this.renderMarketEnvironmentDetails(details.marketEnvironment)}
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">趋势位置 (7%)</div>
                    <div class="breakdown-value ${this.getScoreColor(trendPositionScore)}">${trendPositionScore.toFixed(1)}</div>
                    ${this.renderTrendPositionDetails(details.trendPosition)}
                </div>
                <div class="breakdown-item total">
                    <div class="breakdown-label">小计</div>
                    <div class="breakdown-value">${totalBeforeVolume.toFixed(1)}</div>
                </div>
                <div class="breakdown-item">
                    <div class="breakdown-label">成交量修正</div>
                    <div class="breakdown-value">×${volumeModifier.toFixed(2)}</div>
                </div>
                <div class="breakdown-item final">
                    <div class="breakdown-label">最终得分</div>
                    <div class="breakdown-value">${finalScore.toFixed(1)}</div>
                </div>
            </div>
        `;
    },
    
    /**
     * 渲染市场环境详情
     */
    renderMarketEnvironmentDetails: function(marketEnv) {
        if (!marketEnv || !marketEnv.indices) {
            return '<div class="market-env-detail">暂无市场数据</div>';
        }
        
        const regimeText = this.getMarketRegimeText(marketEnv.regime);
        const regimeClass = marketEnv.regime === 'bullish' ? 'positive' : 
                           marketEnv.regime === 'bearish' ? 'negative' : 'neutral';
        
        return `
            <div class="market-env-detail">
                <div class="market-regime">
                    状态: <span class="${regimeClass}">${regimeText}</span>
                    (${marketEnv.factor.toFixed(3)})
                </div>
                <div class="market-indices">
                    ${this.renderMarketIndices(marketEnv.indices)}
                </div>
            </div>
        `;
    },
    
    /**
     * 创建技术指标详情
     * @param {Object} details - 详细信息
     * @returns {string} HTML
     */
    createTechnicalDetails: function(details) {
        const signals = details.technicalSignals || [];
        
        if (signals.length === 0) {
            return `
                <div class="technical-details">
                    <h4>技术指标详情</h4>
                    <p class="text-muted">暂无技术指标数据</p>
                </div>
            `;
        }
        
        const signalsHtml = signals.map(signal => `
            <div class="signal-item">
                <div class="signal-name">${signal.indicator}</div>
                <div class="signal-text">${signal.signal}</div>
                <div class="signal-strength ${this.getStrengthColor(signal.strength)}">
                    ${(signal.strength * 100).toFixed(0)}%
                </div>
            </div>
        `).join('');
        
        return `
            <div class="technical-details">
                <h4>技术指标详情</h4>
                <div class="signals-grid">
                    ${signalsHtml}
                </div>
            </div>
        `;
    },
    
    /**
     * 创建K线形态详情
     * @param {Object} details - 详细信息
     * @returns {string} HTML
     */
    createPatternDetails: function(details) {
        const patterns = details.patternSignals || [];
        
        if (patterns.length === 0) {
            return `
                <div class="pattern-details">
                    <h4>K线形态详情</h4>
                    <p class="text-muted">未检测到明显形态</p>
                </div>
            `;
        }
        
        const patternsHtml = patterns.map(pattern => `
            <div class="pattern-item">
                <div class="pattern-name">${pattern.pattern}</div>
                <div class="pattern-score ${this.getScoreColor(pattern.finalScore)}">
                    ${pattern.finalScore.toFixed(2)}
                </div>
                <div class="pattern-modifier">
                    修正系数: ${pattern.volumeModifier.toFixed(2)}
                </div>
            </div>
        `).join('');
        
        return `
            <div class="pattern-details">
                <h4>K线形态详情</h4>
                <div class="patterns-grid">
                    ${patternsHtml}
                </div>
            </div>
        `;
    },
    
    /**
     * 创建成交量详情
     * @param {Object} details - 详细信息
     * @returns {string} HTML
     */
    createVolumeDetails: function(details) {
        const volumeRatio = details.volumeRatio || 1.0;
        const modifier = details.volumeModifier || 1.0;
        
        let volumeStatus = '正常';
        let volumeClass = 'normal';
        
        if (volumeRatio > 1.2) {
            volumeStatus = '放量';
            volumeClass = 'high';
        } else if (volumeRatio < 0.8) {
            volumeStatus = '缩量';
            volumeClass = 'low';
        }
        
        return `
            <div class="volume-details">
                <h4>成交量分析</h4>
                <div class="volume-info">
                    <div class="volume-item">
                        <div class="volume-label">成交量比率</div>
                        <div class="volume-value ${volumeClass}">${volumeRatio.toFixed(2)}</div>
                        <div class="volume-status">${volumeStatus}</div>
                    </div>
                    <div class="volume-item">
                        <div class="volume-label">修正系数</div>
                        <div class="volume-value">${modifier.toFixed(2)}</div>
                        <div class="volume-description">影响最终得分</div>
                    </div>
                </div>
            </div>
        `;
    },
    
    /**
     * 获取评分等级 - 基于新评分系统
     * @param {number} score - 得分
     * @returns {string} 等级
     */
    getScoreLevel: function(score) {
        if (score >= 6.0) return 'excellent';
        if (score >= 4.5) return 'good';
        if (score >= 3.0) return 'average';
        if (score >= 1.5) return 'poor';
        return 'very-poor';
    },
    
    /**
     * 获取评分等级文本
     * @param {string} level - 等级
     * @returns {string} 等级文本
     */
    getScoreLevelText: function(level) {
        const texts = {
            'excellent': '优秀',
            'good': '良好',
            'average': '一般',
            'poor': '较差',
            'very-poor': '很差'
        };
        return texts[level] || '未知';
    },
    
    /**
     * 获取信号类型 - 基于新评分系统
     * @param {number} score - 得分
     * @returns {string} 信号类型
     */
    getSignalType: function(score) {
        if (score >= 4.5) return 'buy';
        if (score < 1.5) return 'sell';
        return 'neutral';
    },
    
    /**
     * 获取信号类型文本
     * @param {string} type - 信号类型
     * @returns {string} 信号文本
     */
    getSignalTypeText: function(type) {
        const texts = {
            'buy': '买入信号',
            'sell': '卖出信号',
            'neutral': '中性信号'
        };
        return texts[type] || '未知';
    },
    
    /**
     * 获取信号描述
     * @param {string} type - 信号类型
     * @returns {string} 描述
     */
    getSignalDescription: function(type) {
        const descriptions = {
            'buy': '建议买入，技术面看涨',
            'sell': '建议卖出，技术面看跌',
            'neutral': '建议观望，等待明确信号'
        };
        return descriptions[type] || '';
    },
    
    /**
     * 获取得分颜色类
     * @param {number} score - 得分
     * @returns {string} 颜色类
     */
    getScoreColor: function(score) {
        if (score > 0) return 'positive';
        if (score < 0) return 'negative';
        return 'neutral';
    },
    
    /**
     * 获取强度颜色类
     * @param {number} strength - 强度值
     * @returns {string} 颜色类
     */
    getStrengthColor: function(strength) {
        if (strength > 0.5) return 'strong-positive';
        if (strength > 0) return 'positive';
        if (strength < -0.5) return 'strong-negative';
        if (strength < 0) return 'negative';
        return 'neutral';
    },

    /**
     * 获取市场状态文本
     */
    getMarketRegimeText: function(regime) {
        const regimeMap = {
            'bullish': '牛市',
            'bearish': '熊市',
            'neutral': '中性'
        };
        return regimeMap[regime] || '未知';
    },

    /**
     * 渲染市场指数详情
     */
    renderMarketIndices: function(indices) {
        if (!indices || Object.keys(indices).length === 0) {
            return '<div class="no-data">暂无市场数据</div>';
        }
        
        const indexNameMap = {
            'SSE': '上证指数',
            'SZSE': '深证成指',
            'CSI300': '沪深300'
        };
        
        return Object.entries(indices).map(([key, data]) => {
            const name = indexNameMap[key] || key;
            return `
                <div class="index-item">
                    <strong>${name}</strong>
                    <div class="index-details">
                        趋势: <span class="${data.趋势 === '看涨' ? 'bullish' : 'bearish'}">${data.趋势}</span>
                        ${data['5日涨跌幅'] ? `| 5日: ${data['5日涨跌幅']}` : ''}
                        ${data['年化波动率'] ? `| 波动率: ${data['年化波动率']}` : ''}
                        ${data['RSI'] ? `| RSI: ${data['RSI']}` : ''}
                    </div>
                </div>
            `;
        }).join('');
    },

    /**
     * 渲染趋势位置详情
     */
    renderTrendPositionDetails: function(trendPosition) {
        if (!trendPosition || !trendPosition.position || trendPosition.position === 'unknown') {
            return '<div class="trend-position-detail">暂无周期位置数据</div>';
        }
        
        const positionClass = trendPosition.score_factor > 0.5 ? 'positive' : 
                             trendPosition.score_factor < -0.5 ? 'negative' : 'neutral';
        
        return `
            <div class="trend-position-detail">
                <div class="position-info">
                    位置: <span class="${positionClass}">${trendPosition.position}</span>
                    ${trendPosition.phase ? `(${trendPosition.phase.toFixed(0)}°)` : ''}
                </div>
                <div class="position-score">
                    位置系数: ${trendPosition.score_factor.toFixed(2)}
                </div>
            </div>
        `;
    }
};

// 导出模块
if (typeof module !== 'undefined' && module.exports) {
    module.exports = ScoreDetails;
} 