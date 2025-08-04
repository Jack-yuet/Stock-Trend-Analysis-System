/**
 * 评分对比工具
 */

function compareScores(stockCode) {
    const scoreHistory = JSON.parse(localStorage.getItem('scoreHistory') || '{}');
    const stockScores = scoreHistory[stockCode];
    
    if (!stockScores) {
        console.log(`没有找到股票 ${stockCode} 的评分历史`);
        return;
    }
    
    console.log(`=== 股票 ${stockCode} 评分详情 ===`);
    console.log(`最终评分: ${stockScores.finalScore}`);
    console.log(`评分时间: ${new Date(stockScores.timestamp).toLocaleString()}`);
    console.log('');
    
    console.log('=== 评分明细 ===');
    stockScores.details.breakdown.forEach(item => {
        console.log(`• ${item}`);
    });
    
    console.log('');
    console.log('=== 技术指标详情 ===');
    stockScores.technicalBreakdown.forEach(item => {
        console.log(`• ${item}`);
    });
    
    console.log('');
    console.log('=== K线形态详情 ===');
    stockScores.patternBreakdown.forEach(item => {
        console.log(`• ${item}`);
    });
    
    console.log('');
    console.log('=== 各部分得分 ===');
    console.log(`趋势判断: ${stockScores.details.trendScore}`);
    console.log(`技术指标: ${stockScores.details.technicalScore}`);
    console.log(`K线形态: ${stockScores.details.patternScore}`);
    console.log(`成交量: ${stockScores.details.volumeScore}`);
    console.log(`一致性加分: ${stockScores.details.consistencyBonus}`);
}

function showAllScoreHistory() {
    const scoreHistory = JSON.parse(localStorage.getItem('scoreHistory') || '{}');
    
    console.log('=== 所有股票评分历史 ===');
    Object.keys(scoreHistory).forEach(stockCode => {
        const score = scoreHistory[stockCode];
        console.log(`${stockCode}: ${score.finalScore}分 (${new Date(score.timestamp).toLocaleString()})`);
    });
}

// 在浏览器控制台中调用这些函数来查看评分详情
// compareScores('股票代码') - 查看特定股票的评分详情
// showAllScoreHistory() - 查看所有股票的评分历史 