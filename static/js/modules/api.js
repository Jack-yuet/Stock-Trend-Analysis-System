// API调用模块
const api = {
    // 搜索股票
    searchStock: function(stockName, period) {
        return $.ajax({
            url: '/api/search',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({ 
                stock_name: stockName,
                period: period
            })
        });
    },
    
    // 获取K线图数据
    getKlineData: function(stockCode, period, interval) {
        return $.ajax({
            url: `/api/kline_data/${stockCode}`,
            method: 'GET',
            data: {
                period: period,
                interval: interval
            }
        });
    },
    
    // 获取市场环境数据
    getMarketEnvironment: function(period) {
        return $.ajax({
            url: '/api/market_environment',
            method: 'GET',
            data: {
                period: period || '3mo'
            }
        });
    },
    
    // 获取趋势分析数据
    getTrendAnalysis: function(stockCode, period, marketEnvironment) {
        const requestData = { 
            stock_code: stockCode,
            period: period
        };
        
        // 如果提供了市场环境数据，包含在请求中
        if (marketEnvironment) {
            requestData.market_environment = marketEnvironment;
        }
        
        return $.ajax({
            url: '/api/trend_analysis',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify(requestData)
        });
    },
    
    // 记录评分到后端
    recordScoreToBackend: function(stockCode, analysisResult, score) {
        return $.ajax({
            url: '/api/record_score',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                stock_code: stockCode,
                analysis_result: analysisResult,
                frontend_score: score
            })
        });
    },
    
    // 保存批量分析结果到文件
    saveBatchResults: function(resultsData) {
        return $.ajax({
            url: '/api/save_batch_results',
            method: 'POST',
            contentType: 'application/json',
            data: JSON.stringify({
                results_data: resultsData
            })
        });
    },
    
    // 获取批量分析结果
    getBatchResults: function(filename) {
        return $.ajax({
            url: `/api/get_batch_results/${filename}`,
            method: 'GET'
        });
    },
    
    // 获取股票列表
    getStockList: function() {
        return $.ajax({
            url: '/api/get_stock_list',
            method: 'GET'
        });
    },
    
    // 记录评分历史
    recordScoreHistory: function(stockCode, analysisResult) {
        try {
            // 计算最终评分
            const finalScore = this.calculateFinalScore(analysisResult);
            
            // 创建评分记录
            const scoreRecord = {
                timestamp: new Date().toISOString(),
                stockCode: stockCode,
                stockName: analysisResult.stock_name || '',
                finalScore: finalScore,
                trend_conclusion: analysisResult.trend_conclusion || '',
                technical_indicators: analysisResult.technical_indicators || [],
                candlestick_patterns: analysisResult.candlestick_patterns || [],
                support_resistance: analysisResult.support_resistance || [],
                detailed_summary: analysisResult.detailed_summary || ''
            };
            
            // 从localStorage获取现有历史
            const scoreHistory = JSON.parse(localStorage.getItem('scoreHistory') || '{}');
            
            // 确保该股票的历史记录是数组
            if (!scoreHistory[stockCode]) {
                scoreHistory[stockCode] = [];
            }
            
            // 添加新记录
            scoreHistory[stockCode].push(scoreRecord);
            
            // 只保留最近30天的记录
            const thirtyDaysAgo = new Date();
            thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
            
            scoreHistory[stockCode] = scoreHistory[stockCode].filter(record => {
                const recordDate = new Date(record.timestamp);
                return recordDate >= thirtyDaysAgo;
            });
            
            // 保存回localStorage
            localStorage.setItem('scoreHistory', JSON.stringify(scoreHistory));
            
            console.log(`评分历史已记录: ${stockCode} - ${finalScore}`);
            
        } catch (error) {
            console.error('记录评分历史失败:', error);
        }
    },
    
    // 计算最终评分
    calculateFinalScore: function(analysisResult) {
        // 使用新的评分引擎
        if (typeof ScoreEngine !== 'undefined') {
            return ScoreEngine.calculateFinalScore(analysisResult);
        } else {
            // 兼容旧版本，如果ScoreEngine未加载则使用简化版本
            console.warn('ScoreEngine未加载，使用兼容模式');
            return this.calculateFinalScoreLegacy(analysisResult);
        }
    },
    
    // 兼容旧版本的评分计算
    calculateFinalScoreLegacy: function(analysisResult) {
        let score = 0;
        
        // 简化的评分逻辑
        const trendConclusion = analysisResult.trend_conclusion || analysisResult.综合趋势判断;
        if (trendConclusion) {
            if (trendConclusion.includes('强烈看涨')) {
                score += 3;
            } else if (trendConclusion.includes('看涨')) {
                score += 1.5;
            } else if (trendConclusion.includes('看跌')) {
                score -= 1.5;
            } else if (trendConclusion.includes('强烈看跌')) {
                score -= 3;
            }
        }
        
        // 技术指标信号
        const signals = analysisResult.技术指标信号 || {};
        let bullishCount = 0;
        let bearishCount = 0;
        
        for (const [indicator, signal] of Object.entries(signals)) {
            if (signal.includes('看涨')) {
                score += 0.4;
                bullishCount++;
            } else if (signal.includes('看跌')) {
                score -= 0.4;
                bearishCount++;
            }
        }
        
        // 一致性修正
        if (bullishCount >= 4) {
            score += 0.5;
        } else if (bearishCount >= 4) {
            score -= 0.5;
        }
        
        return Math.max(0, Math.round(score * 10) / 10);
    }
}; 