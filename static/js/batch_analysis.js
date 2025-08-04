/**
 * 批量股票趋势分析
 */

// 全局变量
let stockList = [];
let analysisResults = [];
let stockInfoMap = {};

$(document).ready(function() {
    // 检查API模块是否正确加载
    if (typeof api === 'undefined') {
        console.error('API模块未正确加载');
        showError('系统错误：API模块未正确加载');
        return;
    }
    
    // 页面加载时自动获取股票列表
    loadStockList();
    
    // 绑定分析按钮
    $('#analyzeBtn').click(function() {
        if (stockList && stockList.length > 0) {
            startBatchAnalysis();
        } else {
            showError('股票列表为空，请检查 stock_list.txt 文件');
        }
    });
});

/**
 * 加载股票列表
 */
function loadStockList() {
    api.getStockList()
        .done(function(data) {
            if (data.success) {
                stockList = data.stock_list || [];
                // 构建股票信息Map
                stockInfoMap = {};
                (data.stock_info || []).forEach(item => {
                    stockInfoMap[item.code] = item;
                });
                
                // 更新界面显示
                $('#stockCount').text(data.count || stockList.length);
                updateStockListDisplay(stockList);
            } else {
                showError(data.message);
                $('#stockCount').text('0');
                $('#stockList').text('加载失败');
                stockList = [];
            }
        })
        .fail(function(error) {
            showError('加载股票列表失败，请检查网络连接');
            $('#stockCount').text('0');
            $('#stockList').text('加载失败');
            stockList = [];
        });
}

/**
 * 开始批量分析
 */
async function startBatchAnalysis() {
    if (!stockList || stockList.length === 0) {
        showError('股票列表为空，请检查 stock_list.txt 文件');
        return;
    }
    
    // 显示进度区域
    $('#progressSection').show();
    $('#resultsSection').hide();
    $('#errorMessage').hide();
    
    const totalStocks = stockList.length;
    let buySignals = 0;
    let sellSignals = 0;
    let neutralSignals = 0;
    
    analysisResults = [];
    
    // 首先获取市场环境数据（只获取一次）
    let marketEnvironment = null;
    try {
        $('#progressText').text('获取市场环境数据...');
        $('#currentStock').text('正在获取大盘指数数据');
        
        const marketResult = await api.getMarketEnvironment('3mo');
        if (marketResult.success) {
            marketEnvironment = marketResult.market_environment;
            console.log('市场环境数据获取成功:', marketEnvironment);
        } else {
            console.warn('市场环境数据获取失败，将使用默认值');
            marketEnvironment = {'factor': 0, 'regime': 'neutral', 'details': {}};
        }
    } catch (error) {
        console.error('获取市场环境数据失败:', error);
        marketEnvironment = {'factor': 0, 'regime': 'neutral', 'details': {}};
    }
    
    // 逐个分析股票
    for (let i = 0; i < stockList.length; i++) {
        const stockCode = stockList[i];
        
        // 更新进度
        const progress = ((i + 1) / totalStocks) * 100;
        $('#progressFill').css('width', progress + '%');
        const name = (stockInfoMap[stockCode] && stockInfoMap[stockCode].name) ? stockInfoMap[stockCode].name : stockCode;
        $('#progressText').text(`分析进度: ${i + 1}/${totalStocks}`);
        $('#currentStock').text(`正在分析: ${stockCode} ${name}`);
        
        try {
            // 调用趋势分析API，传入市场环境数据
            const result = await api.getTrendAnalysis(stockCode, '1y', marketEnvironment);
            
            if (result.success) {
                const analysis = result; // API直接返回分析结果，不是包装在data字段中
                
                // 记录分析历史
                recordAnalysisHistory(stockCode, analysis);
                
                // 使用新的评分引擎
                const scoreResult = api.calculateFinalScore(analysis);
                const score = typeof scoreResult === 'object' ? scoreResult.finalScore : scoreResult;
                
                // 立即记录评分到后端
                try {
                    await api.recordScoreToBackend(stockCode, analysis, score);
                } catch (error) {
                    console.error(`记录评分失败: ${stockCode}`, error);
                }
                
                // 判断信号类型 - 基于新评分系统
                let signalType = 'neutral';
                if (score >= 5.0) {
                    signalType = 'buy';
                    buySignals++;
                } else if (score < 2.0) {
                    signalType = 'sell';
                    sellSignals++;
                } else {
                    neutralSignals++;
                }
                
                // 添加到结果列表
                analysisResults.push({
                    stockCode: stockCode,
                    analysis: analysis,
                    score: score,
                    signalType: signalType
                });
            } else {
                console.error(`股票 ${stockCode} 分析失败:`, result.message);
            }
        } catch (error) {
            console.error(`分析股票 ${stockCode} 失败:`, error);
            console.error('错误详情:', error.responseText || error.message);
        }
        
        // 添加延迟避免API限制
        await new Promise(resolve => setTimeout(resolve, 800)); // 减少延迟，因为不再重复获取大盘数据
    }
    
    // 完成分析
    $('#progressText').text('分析完成！');
    $('#currentStock').text('');
    
    // 保存结果到文件并跳转到结果页面
    const resultsData = {
        buySignals: buySignals,
        sellSignals: sellSignals,
        neutralSignals: neutralSignals,
        totalStocks: analysisResults.length,
        analysisResults: analysisResults,
        analysisTime: new Date().toLocaleString(),
        stock_info: Object.values(stockInfoMap),
        marketEnvironment: marketEnvironment, // 保存市场环境数据供结果页面使用
        analysisHistory: JSON.parse(localStorage.getItem('analysisHistory') || '{}') // 保存分析历史用于趋势图
    };
    
    try {
        // 保存到文件
        const saveResult = await api.saveBatchResults(resultsData);
        if (saveResult.success) {
            // 将文件名存储到sessionStorage用于结果页面获取
            sessionStorage.setItem('batchResultsFilename', saveResult.filename);
            // 跳转到结果页面
            window.location.href = '/batch_results';
        } else {
            showError('保存分析结果失败: ' + saveResult.message);
        }
    } catch (error) {
        console.error('保存分析结果失败:', error);
        showError('保存分析结果失败，请重试');
    }
}

/**
 * 导出分析结果
 */
function exportResults() {
    const resultsData = localStorage.getItem('batchAnalysisResults');
    if (!resultsData) {
        showError('没有可导出的数据');
        return;
    }
    
    const results = JSON.parse(resultsData);
    const analysisResults = results.analysisResults || [];
    
    if (analysisResults.length === 0) {
        showError('没有可导出的数据');
        return;
    }
    
    // 创建CSV内容
    let csvContent = '股票代码,公司名称,当前价格,涨跌幅,综合评分,趋势判断,技术信号,K线形态\n';
    
    for (let result of analysisResults) {
        const analysis = result.analysis;
        const row = [
            result.stockCode,
            (stockInfoMap[result.stockCode] && stockInfoMap[result.stockCode].name) || '未知',
            analysis.current_price || 0,
            (analysis.price_change_pct || 0) + '%',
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
    return patterns.map(p => `${p.pattern}:${p.status}`).slice(0, 3).join(', ');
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
 * 记录分析历史
 */
function recordAnalysisHistory(stockCode, analysis) {
    try {
        const analysisHistory = JSON.parse(localStorage.getItem('analysisHistory') || '{}');
        
        if (!analysisHistory[stockCode]) {
            analysisHistory[stockCode] = [];
        }
        
        // 添加新的分析记录
        analysisHistory[stockCode].push({
            timestamp: new Date().toISOString(),
            analysis: analysis
        });
        
        // 只保留最近10次分析记录
        if (analysisHistory[stockCode].length > 10) {
            analysisHistory[stockCode] = analysisHistory[stockCode].slice(-10);
        }
        
        localStorage.setItem('analysisHistory', JSON.stringify(analysisHistory));
        console.log(`记录分析历史: ${stockCode}`);
    } catch (error) {
        console.error('记录分析历史失败:', error);
    }
}

// 美化股票列表显示
function updateStockListDisplay(stockList) {
    if (!Array.isArray(stockList)) return;
    const html = stockList.map(code => {
        const name = (stockInfoMap[code] && stockInfoMap[code].name) ? stockInfoMap[code].name : code;
        return `<span class="stock-code">${code} ${name}</span>`;
    }).join('');
    $('#stockList').html(html);
} 