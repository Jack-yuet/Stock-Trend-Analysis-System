// 全局变量
let currentStockCode = ''; // 存储当前查询的股票代码
let currentKlineData = {}; // 存储K线图数据

// 页面加载完成后绑定事件
$(document).ready(function() {
    // 回车键搜索
    $('#stockInput').keypress(function(e) {
        if (e.which == 13) {
            searchStock();
        }
    });
    
    // 输入框获得焦点时清空错误信息
    $('#stockInput').focus(function() {
        $('#errorMsg').hide();
    });
    
    // 时间范围选择器变化时自动显示K线图
    $('#periodSelect').change(function() {
        if (currentStockCode && currentKlineData) {
            Chart.displayKlineChart(currentKlineData, currentStockCode);
        }
    });
    
    // 检查URL参数，如果有stock参数则自动搜索
    const urlParams = new URLSearchParams(window.location.search);
    const stockParam = urlParams.get('stock');
    if (stockParam) {
        $('#stockInput').val(stockParam);
        searchStock();
    }
});

// 搜索股票
function searchStock() {
    const stockName = $('#stockInput').val().trim();
    
    if (!stockName) {
        UI.showError('请输入股票代码');
        return;
    }
    
    // 获取当前选择的时间范围
    const period = $('#periodSelect').val();
    
    // 显示加载状态
    $('#searchBtn').prop('disabled', true).text('查询中...');
    $('#errorMsg').hide();
    $('#successMsg').hide();
    $('#stockData').hide();
    
    api.searchStock(stockName, period)
        .done(function(data) {
            if (data.success) {
                currentStockCode = stockName; // 保存当前股票名称
                currentKlineData = data.kline_data; // 保存K线图数据
                UI.showSuccess(`成功获取 ${data.basic_info.name} 的数据`);
                displayStockData(data);
            } else {
                UI.showError(data.message);
            }
        })
        .fail(function() {
            UI.showError('网络错误，请稍后重试');
        })
        .always(function() {
            $('#searchBtn').prop('disabled', false).text('查询');
        });
}

// 更新时间范围数据
function updatePeriodData() {
    if (!currentStockCode) {
        UI.showError('请先查询股票代码');
        return;
    }
    
    const period = $('#periodSelect').val();
    
    // 显示加载状态
    $('#periodBtn').prop('disabled', true).text('绘制中...');
    $('#errorMsg').hide();
    
    // 显示K线图内容区域并清空占位符内容
    $('#chartContent').show().html('<div class="loading">正在绘制K线图...</div>');
    
    api.searchStock(currentStockCode, period)
        .done(function(data) {
            if (data.success) {
                currentKlineData = data.kline_data; // 更新K线图数据
                UI.showSuccess(`成功绘制 ${data.basic_info.name} 的${Utils.getPeriodText(period)}K线图`);
                // 更新交易数据和K线图
                UI.displayHistData(data.hist_data);
                Chart.displayKlineChart(currentKlineData, currentStockCode);
            } else {
                UI.showError(data.message);
            }
        })
        .fail(function() {
            UI.showError('网络错误，请稍后重试');
        })
        .always(function() {
            $('#periodBtn').prop('disabled', false).text('绘制K线图');
        });
}

// 显示股票数据
function displayStockData(data) {
    console.log('开始显示股票数据:', data);
    
    // 显示基本信息
    if (data.basic_info) {
        console.log('显示基本信息:', data.basic_info);
        UI.displayBasicInfo(data.basic_info);
    } else {
        console.error('缺少基本信息数据');
    }
    
    // 显示历史数据
    if (data.hist_data) {
        console.log('显示历史数据，共', data.hist_data.length, '条记录');
        UI.displayHistData(data.hist_data);
    } else {
        console.error('缺少历史数据');
    }
    
    // 显示财务数据
    if (data.financial_data) {
        console.log('显示财务数据，共', data.financial_data.length, '条记录');
        UI.displayFinancialData(data.financial_data, data.institutional_holders, currentStockCode);
    } else {
        console.error('缺少财务数据');
    }
    
    // 隐藏K线图内容区域，等待用户点击"绘制K线图"按钮
    $('#chartContent').hide();
    
    // 获取趋势分析数据
    if (data.basic_info && data.basic_info.code) {
        console.log('开始获取趋势分析数据');
        getTrendAnalysis(data.basic_info.code);
    } else {
        console.error('无法获取趋势分析数据，缺少股票代码');
    }
    
    $('#stockData').show();
    console.log('股票数据显示完成');
}

// 获取趋势分析数据
function getTrendAnalysis(stockCode) {
    const period = $('#periodSelect').val();
    
    // 显示趋势分析加载状态
    UI.showTrendAnalysisLoading();
    
    api.getTrendAnalysis(stockCode, period)
        .done(function(data) {
            if (data.success) {
                UI.displayTrendAnalysis(data);
                UI.showSuccess('趋势分析完成');
                
                // 记录评分历史
                api.recordScoreHistory(stockCode, data);
            } else {
                UI.hideTrendAnalysis();
                UI.showError(data.message);
            }
        })
        .fail(function() {
            UI.hideTrendAnalysis();
            UI.showError('趋势分析失败，请稍后重试');
        })
        .always(function() {
            UI.hideTrendAnalysisLoading();
        });
} 