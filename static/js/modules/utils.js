// 工具函数模块
const Utils = {
    // 格式化市值
    formatMarketCap: function(marketCap) {
        if (marketCap >= 1000000000000) {
            return (marketCap / 1000000000000).toFixed(2) + 'T';
        } else if (marketCap >= 1000000000) {
            return (marketCap / 1000000000).toFixed(2) + 'B';
        } else if (marketCap >= 1000000) {
            return (marketCap / 1000000).toFixed(2) + 'M';
        } else if (marketCap >= 1000) {
            return (marketCap / 1000).toFixed(2) + 'K';
        } else {
            return marketCap.toFixed(2);
        }
    },
    
    // 格式化成交量
    formatVolume: function(volume) {
        if (volume >= 1000000000) {
            return (volume / 1000000000).toFixed(2) + 'B';
        } else if (volume >= 1000000) {
            return (volume / 1000000).toFixed(2) + 'M';
        } else if (volume >= 1000) {
            return (volume / 1000).toFixed(2) + 'K';
        } else {
            return volume.toString();
        }
    },
    
    // 获取时间范围文本
    getPeriodText: function(period) {
        const periodMap = {
            '1y': '1年',
            '3y': '3年',
            '7y': '7年'
        };
        return periodMap[period] || period;
    }
}; 