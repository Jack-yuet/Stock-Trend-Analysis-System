/**
 * 批量分析结果页面
 */

$(document).ready(function() {
    // 加载并显示分析结果
    loadAnalysisResults();
    
    // 绑定导出按钮
    $('#exportBtn').click(function() {
        exportResults();
    });
    
    // 绑定趋势图模态框关闭事件
    $('#trendClose').click(function() {
        $('#trendModal').hide();
    });
    
    // 点击模态框外部关闭
    $(window).click(function(event) {
        if (event.target == $('#trendModal')[0]) {
            $('#trendModal').hide();
        }
    });
});

let stockInfoMap = {};

/**
 * 加载分析结果
 */
function loadAnalysisResults() {
    // 从sessionStorage获取文件名
    const filename = sessionStorage.getItem('batchResultsFilename');
    
    if (!filename) {
        showError('没有找到分析结果，请重新进行批量分析');
        return;
    }
    
    // 从文件加载结果
    api.getBatchResults(filename).then(function(response) {
        if (response.success) {
            const results = response.results_data;
            // 构建股票信息Map
            stockInfoMap = {};
            if (results.stock_info && Array.isArray(results.stock_info)) {
                results.stock_info.forEach(item => {
                    stockInfoMap[item.code] = item;
                });
            }
            displayResults(results);
        } else {
            showError('加载分析结果失败: ' + response.message);
        }
    }).catch(function(error) {
        console.error('加载分析结果失败:', error);
        showError('加载分析结果失败，请重试');
    });
}

/**
 * 显示分析结果
 */
function displayResults(results) {
    const {
        buySignals,
        sellSignals,
        neutralSignals,
        totalStocks,
        analysisResults,
        analysisTime
    } = results;
    
    // 更新统计信息
    $('#totalStocks').text(totalStocks);
    $('#buySignals').text(buySignals);
    $('#sellSignals').text(sellSignals);
    $('#neutralSignals').text(neutralSignals);
    
    // 按评分排序
    analysisResults.sort((a, b) => b.score - a.score);
    
    // 显示买入信号股票
    displaySignalTable('buySignalsTable', analysisResults.filter(r => r.signalType === 'buy'));
    
    // 显示卖出信号股票
    displaySignalTable('sellSignalsTable', analysisResults.filter(r => r.signalType === 'sell'));
    
    // 显示所有结果
    displayAllResultsTable(analysisResults);
}

/**
 * 显示信号表格
 */
function displaySignalTable(tableId, results) {
    const tbody = $(`#${tableId} tbody`);
    tbody.empty();
    
    for (let result of results) {
        const analysis = result.analysis;
        const trendChartId = `trend-${result.stockCode}-${Date.now()}`;
        const name = (stockInfoMap[result.stockCode] && stockInfoMap[result.stockCode].name) ? stockInfoMap[result.stockCode].name : result.stockCode;
        
        const row = `
            <tr>
                <td>${result.stockCode}</td>
                <td>${name}</td>
                <td class="score-${getScoreClass(result.score)}">
                    <span class="score-value clickable" onclick="showScoreDetails('${result.stockCode}', ${result.score}, ${JSON.stringify(result.analysis).replace(/"/g, '&quot;').replace(/'/g, '&#39;')})">${result.score}</span>
                </td>
                <td>${getMainSignals(analysis)}</td>
                <td class="trend-cell">
                    <div id="${trendChartId}" class="score-trend-chart"></div>
                </td>
                <td>
                    <a href="/?stock=${result.stockCode}" class="action-btn view-btn" target="_blank">查看详情</a>
                </td>
            </tr>
        `;
        tbody.append(row);
        
        // 绘制评分趋势图
        drawScoreTrendChart(trendChartId, result.stockCode);
    }
}

/**
 * 显示所有结果表格
 */
function displayAllResultsTable(analysisResults) {
    const tbody = $('#allResultsTable tbody');
    tbody.empty();
    
    for (let result of analysisResults) {
        const analysis = result.analysis;
        const trendChartId = `trend-${result.stockCode}-${Date.now()}`;
        const name = (stockInfoMap[result.stockCode] && stockInfoMap[result.stockCode].name) ? stockInfoMap[result.stockCode].name : result.stockCode;
        
        const row = `
            <tr>
                <td>${result.stockCode}</td>
                <td>${name}</td>
                <td class="score-${getScoreClass(result.score)}">
                    <span class="score-value clickable" onclick="showScoreDetails('${result.stockCode}', ${result.score}, ${JSON.stringify(result.analysis).replace(/"/g, '&quot;').replace(/'/g, '&#39;')})">${result.score}</span>
                </td>
                <td>${analysis.trend_conclusion || '无数据'}</td>
                <td>${getTechnicalSignals(analysis)}</td>
                <td>${getPatternSignals(analysis)}</td>
                <td class="trend-cell">
                    <div id="${trendChartId}" class="score-trend-chart"></div>
                </td>
                <td>
                    <a href="/?stock=${result.stockCode}" class="action-btn view-btn" target="_blank">查看详情</a>
                </td>
            </tr>
        `;
        tbody.append(row);
        
        // 绘制评分趋势图
        drawScoreTrendChart(trendChartId, result.stockCode);
    }
}

/**
 * 获取评分样式类
 */
function getScoreClass(score) {
    // 确保score是数字类型
    score = parseFloat(score) || 0;
    
    if (score >= 6.0) return 'score-excellent';
    if (score >= 4.5) return 'score-good';
    if (score >= 3.0) return 'score-average';
    if (score >= 1.5) return 'score-poor';
    return 'score-very-poor';
}

/**
 * 获取主要信号
 */
function getMainSignals(analysis) {
    const signals = [];
    
    // 添加技术指标信号
    const technicalSignals = analysis.technical_indicators || [];
    for (let signal of technicalSignals.slice(0, 3)) {
        if (signal.signal && (signal.signal.includes('看涨') || signal.signal.includes('看跌'))) {
            signals.push(signal.indicator + ':' + signal.signal);
        }
    }
    
    // 添加K线形态信号
    const patterns = analysis.candlestick_patterns || [];
    for (let pattern of patterns.slice(0, 2)) {
        if (pattern.status && (pattern.status.includes('看涨') || pattern.status.includes('看跌'))) {
            signals.push(pattern.pattern + ':' + pattern.status);
        }
    }
    
    return signals.slice(0, 3).join(', ');
}

/**
 * 获取技术指标信号
 */
function getTechnicalSignals(analysis) {
    const signals = analysis.technical_indicators || [];
    return signals.map(s => `${s.indicator}:${s.signal}`).slice(0, 3).join(', ');
}

/**
 * 获取K线形态信号
 */
function getPatternSignals(analysis) {
    const patterns = analysis.candlestick_patterns || [];
    // 只保留有实际形态的内容
    return patterns
        .filter(p => p.status && !p.status.includes('未检测到明显形态') && !p.status.includes('形态不成立') && !p.status.includes('形态弱'))
        .map(p => `${p.pattern}:${p.status}`)
        .slice(0, 3)
        .join(', ');
}

/**
 * 导出分析结果
 */
function exportResults() {
    // 从sessionStorage获取文件名
    const filename = sessionStorage.getItem('batchResultsFilename');
    
    if (!filename) {
        showError('没有可导出的数据');
        return;
    }
    
    // 从文件加载结果
    api.getBatchResults(filename).then(function(response) {
        if (response.success) {
            const results = response.results_data;
            const analysisResults = results.analysisResults || [];
            
            if (analysisResults.length === 0) {
                showError('没有可导出的数据');
                return;
            }
            
            exportResultsToCSV(analysisResults);
        } else {
            showError('加载导出数据失败: ' + response.message);
        }
    }).catch(function(error) {
        console.error('加载导出数据失败:', error);
        showError('加载导出数据失败，请重试');
    });
}

/**
 * 导出结果到CSV
 */
function exportResultsToCSV(analysisResults) {
    
    // 创建CSV内容
    let csvContent = '股票代码,股票名称,综合评分,趋势判断,技术信号,K线形态\n';
    
    for (let result of analysisResults) {
        const analysis = result.analysis;
        const name = (stockInfoMap[result.stockCode] && stockInfoMap[result.stockCode].name) ? stockInfoMap[result.stockCode].name : result.stockCode;
        const row = [
            result.stockCode,
            name,
            result.score,
            analysis.trend_conclusion || '无数据',
            getTechnicalSignals(analysis),
            getPatternSignals(analysis)
        ];
        csvContent += row.map(field => `"${field}"`).join(',') + '\n';
    }
    
    // 创建下载链接
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    const url = URL.createObjectURL(blob);
    link.setAttribute('href', url);
    link.setAttribute('download', `股票趋势分析结果_${new Date().toISOString().split('T')[0]}.csv`);
    link.style.visibility = 'hidden';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

/**
 * 显示错误信息
 */
function showError(message) {
    $('#errorMessage').text(message).show();
    setTimeout(() => {
        $('#errorMessage').hide();
    }, 5000);
}

/**
 * 绘制评分趋势图 - 重构版本
 * 使用新的评分引擎计算历史评分
 */
function drawScoreTrendChart(chartId, stockCode) {
    // 从文件数据中获取分析历史
    const filename = sessionStorage.getItem('batchResultsFilename');
    if (!filename) {
        $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
        return;
    }
    
    // 从文件加载分析历史
    api.getBatchResults(filename).then(function(response) {
        if (response.success) {
            const results = response.results_data;
            const analysisHistory = results.analysisHistory || {};
            const stockAnalyses = analysisHistory[stockCode];
            
            if (!stockAnalyses || !Array.isArray(stockAnalyses) || stockAnalyses.length === 0) {
                $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
                $(`#${chartId}`).click(function() {
                    showNoDataModal(stockCode);
                });
                return;
            }
            
            // 使用新的评分引擎计算历史评分
            const scoreHistory = [];
            for (const analysis of stockAnalyses) {
                if (typeof ScoreEngine !== 'undefined' && analysis.analysis) {
                    try {
                        const scoreResult = ScoreEngine.calculateFinalScore(analysis.analysis);
                        scoreHistory.push({
                            timestamp: analysis.timestamp,
                            finalScore: scoreResult.finalScore,
                            breakdown: scoreResult.breakdown,
                            details: scoreResult.details,
                            analysis: analysis.analysis
                        });
                    } catch (error) {
                        console.error('计算历史评分失败:', error);
                    }
                }
            }
            
            if (scoreHistory.length === 0) {
                $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
                $(`#${chartId}`).click(function() {
                    showNoDataModal(stockCode);
                });
                return;
            }
            
            // 按时间排序 - 从远到近（图表显示需要）
            scoreHistory.sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
            
            // 过滤最近一周的数据
            const oneWeekAgo = new Date();
            oneWeekAgo.setDate(oneWeekAgo.getDate() - 7);
            
            const recentScores = scoreHistory.filter(score => {
                const scoreDate = new Date(score.timestamp);
                return scoreDate >= oneWeekAgo;
            });
            
            if (recentScores.length === 0) {
                $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
                $(`#${chartId}`).click(function() {
                    showNoDataModal(stockCode);
                });
                return;
            }
            
            // 优化缩小版图表数据
            let displayData = recentScores;
            
            // 如果数据点太多，进行采样以减少密度
            if (recentScores.length > 5) {
                const step = Math.floor(recentScores.length / 5);
                displayData = [];
                for (let i = 0; i < recentScores.length; i += step) {
                    displayData.push(recentScores[i]);
                }
                // 确保包含最后一个点
                if (displayData[displayData.length - 1] !== recentScores[recentScores.length - 1]) {
                    displayData.push(recentScores[recentScores.length - 1]);
                }
            }
            
            // 绘制趋势图
            drawTrendChart(chartId, displayData, stockCode);
            
        } else {
            $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
        }
    }).catch(function(error) {
        console.error('加载分析历史失败:', error);
        $(`#${chartId}`).html('<div class="no-trend-data">暂无数据</div>');
    });
}

/**
 * 绘制趋势图表
 */
function drawTrendChart(chartId, displayData, stockCode) {
    const dates = displayData.map(score => {
        const date = new Date(score.timestamp);
        return date.toLocaleString('zh-CN', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    });
    
    const scores = displayData.map(score => score.finalScore);
    
    // 创建缩小版图表
    const trace = {
        x: dates,
        y: scores,
        type: 'scatter',
        mode: 'lines+markers',
        name: '评分',
        line: {
            color: '#667eea',
            width: 2
        },
        marker: {
            size: 4,
            color: '#667eea'
        },
        fill: 'tonexty',
        fillcolor: 'rgba(102, 126, 234, 0.1)'
    };
    
    const layout = {
        xaxis: {
            showgrid: false,
            zeroline: false,
            showticklabels: false
        },
        yaxis: {
            showgrid: false,
            zeroline: false,
            showticklabels: false
        },
        plot_bgcolor: 'transparent',
        paper_bgcolor: 'transparent',
        font: {
            family: 'Arial, sans-serif',
            size: 10
        },
        margin: {
            l: 10,
            r: 10,
            t: 10,
            b: 10
        },
        hovermode: 'closest',
        showlegend: false
    };
    
    const config = {
        responsive: true,
        displayModeBar: false,
        staticPlot: true
    };
    
    Plotly.newPlot(chartId, [trace], layout, config);
    
    // 添加点击事件
    $(`#${chartId}`).off('click').on('click', function() {
        console.log('趋势图被点击:', { stockCode, displayData });
        showTrendDetailModal(stockCode, displayData);
    });
}

/**
 * 显示评分趋势详情模态框 - 重构版本
 */
function showTrendDetailModal(stockCode, scoreHistory) {
    console.log('显示趋势详情模态框:', { stockCode, scoreHistory });
    
    // 准备详细图表数据 - 按时间从远到近排序（图表显示需要）
    const sortedHistory = [...scoreHistory].sort((a, b) => new Date(a.timestamp) - new Date(b.timestamp));
    
    const dates = sortedHistory.map(score => {
        const date = new Date(score.timestamp);
        return date.toLocaleString('zh-CN', { 
            month: 'short', 
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
        });
    });
    
    const scores = sortedHistory.map(score => score.finalScore);
    
    // 创建详细图表
    const trace = {
        x: dates,
        y: scores,
        type: 'scatter',
        mode: 'lines+markers',
        name: '评分',
        line: {
            color: '#667eea',
            width: 3
        },
        marker: {
            size: 8,
            color: '#667eea',
            line: {
                color: '#ffffff',
                width: 2
            }
        },
        fill: 'tonexty',
        fillcolor: 'rgba(102, 126, 234, 0.1)'
    };
    
    const layout = {
        xaxis: {
            title: '查询时间',
            gridcolor: '#f1f3f4',
            zeroline: false
        },
        yaxis: {
            title: '评分',
            gridcolor: '#f1f3f4',
            zeroline: false
        },
        plot_bgcolor: 'white',
        paper_bgcolor: 'white',
        font: {
            family: 'Arial, sans-serif',
            size: 12
        },
        margin: {
            l: 60,
            r: 40,
            t: 60,
            b: 60
        },
        hovermode: 'closest',
        showlegend: false
    };
    
    const config = {
        responsive: true,
        displayModeBar: false
    };
    
    // 修改header内容
    $("#trendModal .trend-modal-header").html(`
        <h3 style='flex:1;text-align:left;margin:0;font-size:1.3em;font-weight:600;'>评分趋势变化 - ${stockInfoMap[stockCode] ? stockInfoMap[stockCode].name : stockCode} - ${stockCode}</h3>
        <span class="trend-close" id="trendClose">&times;</span>
    `);
    
    // 重新绑定关闭事件
    $('#trendClose').off('click').on('click', function() {
        $('#trendModal').hide();
    });

    // 创建模态框内容
    const modalContent = `
        <div class="trend-chart-container">
            <div id="trendChartLarge" class="trend-chart-large"></div>
        </div>
        <div class="trend-history-table">
            <h4>评分历史详情</h4>
            <div class="table-container">
                <div class="scrollable-table">
                    <table class="data-table" id="trendHistoryTable">
                        <thead>
                            <tr>
                                <th>查询时间</th>
                                <th>评分</th>
                                <th>趋势得分</th>
                                <th>技术得分</th>
                                <th>形态得分</th>
                                <th>成交量修正</th>
                                <th>信号类型</th>
                            </tr>
                        </thead>
                        <tbody>
                            ${generateTrendHistoryRows(scoreHistory)}
                        </tbody>
                    </table>
                </div>
            </div>
        </div>
    `;
    
    $('#trendModalBody').html(modalContent);
    
    // 显示模态框
    $('#trendModal').show();
    
    // 绘制大图
    setTimeout(() => {
        Plotly.newPlot('trendChartLarge', [trace], layout, config);
    }, 100);
}

/**
 * 生成趋势历史记录行 - 重构版本
 */
function generateTrendHistoryRows(scoreHistory) {
    let html = '';
    
    // 按时间从近到远排序（表格显示需要）
    const sortedHistory = [...scoreHistory].sort((a, b) => new Date(b.timestamp) - new Date(a.timestamp));
    
    sortedHistory.forEach((score, index) => {
        const date = new Date(score.timestamp);
        const dateStr = date.toLocaleString('zh-CN', {
            year: 'numeric',
            month: '2-digit',
            day: '2-digit',
            hour: '2-digit',
            minute: '2-digit'
        });
        
        const scoreClass = getScoreClass(score.finalScore);
        const breakdown = score.breakdown || {};
        const signalType = getSignalType(score.finalScore);
        const signalText = getSignalTypeText(signalType);
        
        html += `
            <tr>
                <td>${dateStr}</td>
                <td class="${scoreClass}">${score.finalScore.toFixed(1)}</td>
                <td class="${getScoreColor(breakdown.trendScore || 0)}">${(breakdown.trendScore || 0).toFixed(1)}</td>
                <td class="${getScoreColor(breakdown.technicalScore || 0)}">${(breakdown.technicalScore || 0).toFixed(1)}</td>
                <td class="${getScoreColor(breakdown.patternScore || 0)}">${(breakdown.patternScore || 0).toFixed(1)}</td>
                <td>×${(breakdown.volumeModifier || 1.0).toFixed(2)}</td>
                <td class="signal-${signalType}">${signalText}</td>
            </tr>
        `;
    });
    
    return html;
}

/**
 * 获取趋势判断文本
 */
function getTrendText(trendConclusion) {
    if (!trendConclusion) return '--';
    return trendConclusion.length > 30 ? trendConclusion.substring(0, 30) + '...' : trendConclusion;
}

/**
 * 获取技术信号文本
 */
function getTechnicalText(technicalIndicators) {
    if (!technicalIndicators || technicalIndicators.length === 0) return '--';
    
    const signals = technicalIndicators
        .filter(item => item.signal && (item.signal.includes('看涨') || item.signal.includes('看跌')))
        .slice(0, 2)
        .map(item => `${item.indicator}:${item.signal}`);
    
    return signals.length > 0 ? signals.join(', ') : '--';
}

/**
 * 获取K线形态文本
 */
function getPatternText(patterns) {
    if (!patterns || patterns.length === 0) return '--';
    
    const validPatterns = patterns
        .filter(pattern => pattern.status && !pattern.status.includes('未检测到明显形态'))
        .slice(0, 2)
        .map(pattern => `${pattern.pattern}:${pattern.status}`);
    
    return validPatterns.length > 0 ? validPatterns.join(', ') : '--';
}

/**
 * 获取评分样式类
 */
function getScoreClass(score) {
    // 确保score是数字类型
    score = parseFloat(score) || 0;
    
    if (score >= 6.0) return 'score-excellent';
    if (score >= 4.5) return 'score-good';
    if (score >= 3.0) return 'score-average';
    if (score >= 1.5) return 'score-poor';
    return 'score-very-poor';
}

/**
 * 获取得分颜色类
 */
function getScoreColor(score) {
    if (score > 0) return 'positive';
    if (score < 0) return 'negative';
    return 'neutral';
}

/**
 * 关闭趋势详情模态框
 */
function closeTrendModal() {
    $('#trendModal').hide();
}

/**
 * 显示无数据模态框
 */
function showNoDataModal(stockCode) {
    const modalContent = `
        <div class="trend-chart-container">
            <h4>暂无评分数据</h4>
            <div style="text-align: center; padding: 50px; color: #6c757d;">
                <p>该股票暂无评分历史数据</p>
                <p>请先进行单独查询或批量分析来生成评分记录</p>
            </div>
        </div>
    `;
    
    $('#trendModalBody').html(modalContent);
    $('#trendModal').show();
}

/**
 * 显示评分详情
 * @param {string} stockCode - 股票代码
 * @param {number} score - 评分
 * @param {Object} analysis - 分析结果
 */
function showScoreDetails(stockCode, score, analysis) {
    try {
        console.log('显示评分详情:', { stockCode, score, analysis });
        
        // 确保score是数字类型
        if (typeof score === 'object' && score.finalScore !== undefined) {
            score = score.finalScore;
        }
        score = parseFloat(score) || 0;
        
        // 确保analysis是对象
        if (typeof analysis === 'string') {
            analysis = JSON.parse(analysis);
        }
        
        // 检查评分引擎是否可用
        if (typeof ScoreEngine !== 'undefined') {
            console.log('ScoreEngine可用，计算详细分解...');
            const scoreResult = ScoreEngine.calculateFinalScore(analysis);
            console.log('评分结果:', scoreResult);
            
            if (typeof ScoreDetails !== 'undefined') {
                console.log('ScoreDetails可用，显示详细模态框...');
                // 获取股票名称
                const stockName = (stockInfoMap[stockCode] && stockInfoMap[stockCode].name) ? 
                                  stockInfoMap[stockCode].name : stockCode;
                ScoreDetails.showScoreDetails(scoreResult, stockCode, stockName);
            } else {
                console.log('ScoreDetails不可用，使用简化版...');
                showSimpleScoreDetails(stockCode, score, analysis);
            }
        } else {
            console.log('ScoreEngine不可用，使用简化版...');
            showSimpleScoreDetails(stockCode, score, analysis);
        }
    } catch (error) {
        console.error('显示评分详情失败:', error);
        showSimpleScoreDetails(stockCode, score, analysis);
    }
}

/**
 * 显示简化版评分详情
 * @param {string} stockCode - 股票代码
 * @param {number} score - 评分
 * @param {Object} analysis - 分析结果
 */
function showSimpleScoreDetails(stockCode, score, analysis) {
    // 确保score是数字类型
    score = parseFloat(score) || 0;
    
    // 获取股票名称，优先使用stockInfoMap
    const stockName = (stockInfoMap[stockCode] && stockInfoMap[stockCode].name) ? 
                      stockInfoMap[stockCode].name : stockCode;
    
    const modal = `
        <div class="modal fade" id="simpleScoreModal" tabindex="-1" role="dialog">
            <div class="modal-dialog modal-lg" role="document">
                <div class="modal-content">
                    <div class="modal-header">
                        <h5 class="modal-title">评分详情 - ${stockName} - ${stockCode}</h5>
                        <button type="button" class="close" data-dismiss="modal">
                            <span>&times;</span>
                        </button>
                    </div>
                    <div class="modal-body">
                        <div class="row">
                            <div class="col-md-6">
                                <div class="score-card ${getScoreClass(score)}">
                                    <h3>最终评分</h3>
                                    <div class="score-value">${score.toFixed(1)}</div>
                                    <div class="score-level">${getScoreLevelText(getScoreClass(score))}</div>
                                </div>
                            </div>
                            <div class="col-md-6">
                                <div class="signal-card ${getSignalType(score)}">
                                    <h3>信号类型</h3>
                                    <div class="signal-value">${getSignalTypeText(getSignalType(score))}</div>
                                    <div class="signal-description">${getSignalDescription(getSignalType(score))}</div>
                                </div>
                            </div>
                        </div>
                        <div class="analysis-details mt-4">
                            <h4>分析详情</h4>
                            <div class="detail-item">
                                <strong>趋势判断:</strong> ${analysis.trend_conclusion || analysis.综合趋势判断 || '无数据'}
                            </div>
                            <div class="detail-item">
                                <strong>技术指标:</strong> ${getTechnicalSignals(analysis)}
                            </div>
                            <div class="detail-item">
                                <strong>K线形态:</strong> ${getPatternSignals(analysis)}
                            </div>
                        </div>
                    </div>
                    <div class="modal-footer">
                        <button type="button" class="btn btn-secondary" data-dismiss="modal">关闭</button>
                    </div>
                </div>
            </div>
        </div>
    `;
    
    $('body').append(modal);
    $('#simpleScoreModal').modal('show');
    
    $('#simpleScoreModal').on('hidden.bs.modal', function() {
        $(this).remove();
    });
}

/**
 * 获取评分等级文本
 */
function getScoreLevelText(level) {
    const texts = {
        'score-excellent': '优秀',
        'score-good': '良好',
        'score-average': '一般',
        'score-poor': '较差',
        'score-very-poor': '很差'
    };
    return texts[level] || '未知';
}

/**
 * 获取信号类型 - 基于新评分系统
 */
function getSignalType(score) {
    // 确保score是数字类型
    score = parseFloat(score) || 0;
    
    if (score >= 4.5) return 'buy';
    if (score < 1.5) return 'sell';
    return 'neutral';
}

/**
 * 获取信号类型文本
 */
function getSignalTypeText(type) {
    const texts = {
        'buy': '买入信号',
        'sell': '卖出信号',
        'neutral': '中性信号'
    };
    return texts[type] || '未知';
}

/**
 * 获取信号描述
 */
function getSignalDescription(type) {
    const descriptions = {
        'buy': '建议买入，技术面看涨',
        'sell': '建议卖出，技术面看跌',
        'neutral': '建议观望，等待明确信号'
    };
    return descriptions[type] || '';
} 