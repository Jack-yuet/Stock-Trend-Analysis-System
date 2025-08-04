// UI显示模块
const UI = {
    // 显示基本信息
    displayBasicInfo: function(basicInfo) {
        const html = `
            <div class="info-card">
                <div class="info-label">公司名称</div>
                <div class="info-value">${basicInfo.name}</div>
            </div>
            <div class="info-card">
                <div class="info-label">股票代码</div>
                <div class="info-value">${basicInfo.code}</div>
            </div>
            <div class="info-card">
                <div class="info-label">行业分类</div>
                <div class="info-value">${basicInfo.industry}</div>
            </div>
            <div class="info-card">
                <div class="info-label">板块分类</div>
                <div class="info-value">${basicInfo.sector}</div>
            </div>
            <div class="info-card">
                <div class="info-label">市值</div>
                <div class="info-value format-number">${Utils.formatMarketCap(basicInfo.market_cap)}</div>
            </div>
            <div class="info-card">
                <div class="info-label">当前价格</div>
                <div class="info-value">$${basicInfo.current_price.toFixed(2)}</div>
            </div>
            <div class="info-card">
                <div class="info-label">市盈率</div>
                <div class="info-value">${basicInfo.pe_ratio ? basicInfo.pe_ratio.toFixed(2) : 'N/A'}</div>
            </div>
            <div class="info-card">
                <div class="info-label">股息率</div>
                <div class="info-value">${basicInfo.dividend_yield ? (basicInfo.dividend_yield * 100).toFixed(2) + '%' : 'N/A'}</div>
            </div>
        `;
        $('#basicInfo').html(html);
    },
    
    // 显示历史数据
    displayHistData: function(histData) {
        let html = '';
        histData.forEach(function(item) {
            const changeClass = item.daily_return > 0 ? 'change-up' : 
                              item.daily_return < 0 ? 'change-down' : '';
            const changeSymbol = item.daily_return > 0 ? '+' : '';
            
            // 处理K线形态的颜色标注
            let patternsHtml = '';
            let patternArr = [];
            if (item.patterns && item.patterns.trim()) {
                patternArr = item.patterns.split(',').map(p => p.trim());
            }
            if (patternArr.length > 0) {
                const firstPattern = patternArr[0];
                patternsHtml = UI._getColoredPattern(firstPattern);
            }
            
            html += `
                <tr>
                    <td>${item.date}</td>
                    <td>$${item.open.toFixed(2)}</td>
                    <td>$${item.high.toFixed(2)}</td>
                    <td>$${item.low.toFixed(2)}</td>
                    <td>$${item.close.toFixed(2)}</td>
                    <td class="format-number">${Utils.formatVolume(item.volume)}</td>
                    <td class="${changeClass}">${changeSymbol}${item.daily_return.toFixed(2)}%</td>
                    <td class="patterns-cell">${patternsHtml}</td>
                </tr>
            `;
            // 其余形态写在新的一行
            if (patternArr.length > 1) {
                for (let i = 1; i < patternArr.length; i++) {
                    html += `
                        <tr>
                            <td></td><td></td><td></td><td></td><td></td><td></td><td></td>
                            <td class="patterns-cell">${UI._getColoredPattern(patternArr[i])}</td>
                        </tr>
                    `;
                }
            }
        });
        $('#histTable tbody').html(html);
    },

    // 单个K线形态着色辅助
    _getColoredPattern: function(pattern) {
        let colorClass = 'pattern-neutral';
        if (pattern.includes('看涨') || 
            pattern.includes('锤子线') || 
            pattern.includes('启明星') || 
            pattern.includes('三白兵') || 
            pattern.includes('刺穿线') || 
            pattern.includes('倒锤子线') || 
            pattern.includes('上升三法')) {
            colorClass = 'pattern-bullish';
        } else if (pattern.includes('看跌') || 
                   pattern.includes('上吊线') || 
                   pattern.includes('黄昏星') || 
                   pattern.includes('三乌鸦') || 
                   pattern.includes('乌云盖顶') || 
                   pattern.includes('流星线') || 
                   pattern.includes('下降三法') || 
                   pattern.includes('跌破支撑长阴线')) {
            colorClass = 'pattern-bearish';
        }
        return `<span class="${colorClass}">${pattern}</span>`;
    },
    
    // 显示财务数据
    displayFinancialData: function(financialData, institutionalData, stockCode) {
        console.log('displayFinancialData 被调用:', { financialData, institutionalData, stockCode });
        
        // 财务指标详细信息
        const financialDetails = {
            '市值': {
                title: '市值 (Market Cap)',
                description: '市值是指公司所有流通股票的总价值，反映公司的整体规模。',
                calculation: '市值 = 股票价格 × 流通股数',
                interpretation: '市值反映公司的整体规模和市场地位。大市值公司通常更稳定，小市值公司可能有更大的成长潜力。'
            },
            '总营收': {
                title: '总营收 (Total Revenue)',
                description: '总营收是指企业在日常活动中形成的、会导致所有者权益增加的、与所有者投入资本无关的经济利益的总流入。',
                calculation: '总营收 = 主营业务收入 + 其他业务收入',
                interpretation: '总营收反映企业的经营规模和市场地位。收入增长通常表明企业经营良好，但也要关注收入质量和可持续性。'
            },
            '净利润': {
                title: '净利润 (Net Income)',
                description: '净利润是指企业在一定会计期间的经营成果，是收入减去费用后的净额。',
                calculation: '净利润 = 营业收入 - 营业成本 - 期间费用 - 所得税',
                interpretation: '净利润反映企业的盈利能力。净利润增长表明企业盈利能力强，但也要关注盈利质量和可持续性。'
            },
            '每股收益(TTM)': {
                title: '每股收益 (EPS TTM)',
                description: '每股收益是指普通股股东每持有一股所能享有的企业净利润或需承担的企业净亏损。TTM表示过去12个月。',
                calculation: '每股收益 = 净利润 / 普通股股数',
                interpretation: '每股收益是衡量企业盈利能力的重要指标。EPS越高，表明企业为股东创造的价值越多。TTM数据更稳定。'
            },
            '市盈率(TTM)': {
                title: '市盈率 (P/E Ratio TTM)',
                description: '市盈率是股票价格与每股收益的比率，反映投资者愿意为每1元净利润支付的价格。TTM表示过去12个月。',
                calculation: '市盈率 = 股票价格 / 每股收益',
                interpretation: '市盈率反映股票的估值水平。较低的市盈率可能表明股票被低估，但也要结合行业特点和成长性分析。TTM数据更稳定。'
            },
            '市净率': {
                title: '市净率 (P/B Ratio)',
                description: '市净率是股票价格与每股净资产的比率，反映投资者愿意为每1元净资产支付的价格。',
                calculation: '市净率 = 股票价格 / 每股净资产',
                interpretation: '市净率反映股票的估值水平。较低的市净率可能表明股票被低估，但也要考虑资产质量和盈利能力。'
            },
            '市销率(TTM)': {
                title: '市销率 (P/S Ratio TTM)',
                description: '市销率是股票价格与每股销售额的比率，反映投资者愿意为每1元销售额支付的价格。TTM表示过去12个月。',
                calculation: '市销率 = 股票价格 / 每股销售额',
                interpretation: '市销率反映股票的估值水平。较低的市销率可能表明股票被低估，但也要考虑行业特点和利润率。'
            },
            '股息率': {
                title: '股息率 (Dividend Yield)',
                description: '股息率是年度股息与股票价格的比率，反映投资者通过股息获得的收益率。',
                calculation: '股息率 = 年度股息 / 股票价格 × 100%',
                interpretation: '股息率反映股票的投资价值。较高的股息率可能表明股票被低估，但也要关注股息的可持续性。'
            },
            'ROE': {
                title: '净资产收益率 (ROE)',
                description: '净资产收益率是净利润与平均股东权益的比率，反映企业运用自有资本的效率。',
                calculation: 'ROE = 净利润 / 平均股东权益 × 100%',
                interpretation: 'ROE反映企业的盈利能力。较高的ROE表明企业运用资本的效率高，为股东创造的价值多。'
            },
            'ROA': {
                title: '总资产收益率 (ROA)',
                description: '总资产收益率是净利润与平均总资产的比率，反映企业运用全部资产的效率。',
                calculation: 'ROA = 净利润 / 平均总资产 × 100%',
                interpretation: 'ROA反映企业的资产利用效率。较高的ROA表明企业运用资产的效率高，盈利能力强。'
            },
            '资产负债率': {
                title: '资产负债率 (Debt-to-Equity Ratio)',
                description: '资产负债率是总负债与总资产的比率，反映企业的债务水平和财务风险。',
                calculation: '资产负债率 = 总负债 / 总资产 × 100%',
                interpretation: '资产负债率反映企业的财务风险。较高的比率表明债务水平高，财务风险大，但也要考虑行业特点。'
            },
            '流动比率': {
                title: '流动比率 (Current Ratio)',
                description: '流动比率是流动资产与流动负债的比率，反映企业的短期偿债能力。',
                calculation: '流动比率 = 流动资产 / 流动负债',
                interpretation: '流动比率反映企业的短期偿债能力。比率越高，短期偿债能力越强，但过高可能表明资金利用效率低。'
            },
            '速动比率': {
                title: '速动比率 (Quick Ratio)',
                description: '速动比率是速动资产与流动负债的比率，反映企业的即时偿债能力。',
                calculation: '速动比率 = (流动资产 - 存货) / 流动负债',
                interpretation: '速动比率反映企业的即时偿债能力。比率越高，即时偿债能力越强，通常认为1:1较为合理。'
            },
            '总资产': {
                title: '总资产 (Total Assets)',
                description: '总资产是指企业拥有或控制的、能够带来经济利益的全部资源。',
                calculation: '总资产 = 流动资产 + 非流动资产',
                interpretation: '总资产规模反映企业的整体实力和经营规模。资产规模越大，通常表明企业实力越强，但也要关注资产质量和利用效率。'
            },
            '总负债': {
                title: '总负债 (Total Liabilities)',
                description: '总负债是指企业承担的、预期会导致经济利益流出企业的现时义务。',
                calculation: '总负债 = 流动负债 + 非流动负债',
                interpretation: '总负债反映企业的债务水平。负债过高可能增加财务风险，但适度的负债可以发挥财务杠杆作用。'
            },
            '股东权益': {
                title: '股东权益 (Shareholders\' Equity)',
                description: '股东权益是指企业资产扣除负债后由所有者享有的剩余权益。',
                calculation: '股东权益 = 总资产 - 总负债',
                interpretation: '股东权益反映企业的净资产价值，是衡量企业财务健康状况的重要指标。权益越高，企业越稳健。'
            },
            '营业收入': {
                title: '营业收入 (Revenue)',
                description: '营业收入是指企业在日常活动中形成的、会导致所有者权益增加的、与所有者投入资本无关的经济利益的总流入。',
                calculation: '营业收入 = 主营业务收入 + 其他业务收入',
                interpretation: '营业收入反映企业的经营规模和市场地位。收入增长通常表明企业经营良好，但也要关注收入质量和可持续性。'
            },
            '每股收益': {
                title: '每股收益 (EPS)',
                description: '每股收益是指普通股股东每持有一股所能享有的企业净利润或需承担的企业净亏损。',
                calculation: '每股收益 = 净利润 / 普通股股数',
                interpretation: '每股收益是衡量企业盈利能力的重要指标。EPS越高，表明企业为股东创造的价值越多。'
            },
            '市盈率': {
                title: '市盈率 (P/E Ratio)',
                description: '市盈率是股票价格与每股收益的比率，反映投资者愿意为每1元净利润支付的价格。',
                calculation: '市盈率 = 股票价格 / 每股收益',
                interpretation: '市盈率反映股票的估值水平。较低的市盈率可能表明股票被低估，但也要结合行业特点和成长性分析。'
            },
            '净资产收益率': {
                title: '净资产收益率 (ROE)',
                description: '净资产收益率是净利润与平均股东权益的比率，反映企业运用自有资本的效率。',
                calculation: 'ROE = 净利润 / 平均股东权益 × 100%',
                interpretation: 'ROE反映企业的盈利能力。较高的ROE表明企业运用资本的效率高，为股东创造的价值多。'
            },
            '总资产收益率': {
                title: '总资产收益率 (ROA)',
                description: '总资产收益率是净利润与平均总资产的比率，反映企业运用全部资产的效率。',
                calculation: 'ROA = 净利润 / 平均总资产 × 100%',
                interpretation: 'ROA反映企业的资产利用效率。较高的ROA表明企业运用资产的效率高，盈利能力强。'
            },
            '毛利率': {
                title: '毛利率 (Gross Margin)',
                description: '毛利率是毛利润与营业收入的比率，反映企业的盈利能力。',
                calculation: '毛利率 = (营业收入 - 营业成本) / 营业收入 × 100%',
                interpretation: '毛利率反映企业的盈利能力。较高的毛利率表明企业有较强的定价能力或成本控制能力。'
            },
            '净利率': {
                title: '净利率 (Net Margin)',
                description: '净利率是净利润与营业收入的比率，反映企业的盈利能力。',
                calculation: '净利率 = 净利润 / 营业收入 × 100%',
                interpretation: '净利率反映企业的盈利能力。较高的净利率表明企业有较强的盈利能力，但也要关注可持续性。'
            }
        };

        // 显示财务报表数据
        if (financialData && financialData.length > 0) {
            console.log('开始处理财务数据，共', financialData.length, '条记录');
            let html = '';
            financialData.forEach(function(item, index) {
                console.log('处理财务数据项:', item);
                const financialDetail = financialDetails[item.indicator] || {
                    title: item.indicator,
                    description: '暂无详细说明',
                    interpretation: ''
                };
                
                html += `
                    <tr class="financial-row" data-financial-index="${index}">
                        <td>${item.indicator}</td>
                        <td class="format-number">${item.value}${item.unit || ''}</td>
                    </tr>
                    <tr class="financial-description-row">
                        <td colspan="2">
                            <div class="financial-description" id="financial-desc-${index}">
                                <h5>${financialDetail.title}</h5>
                                <p><strong>描述：</strong>${financialDetail.description}</p>
                                ${financialDetail.interpretation ? `<div class="interpretation"><strong>解读：</strong>${financialDetail.interpretation}</div>` : ''}
                            </div>
                        </td>
                    </tr>
                `;
            });
            $('#financialTable tbody').html(html);
            
            // 绑定财务数据点击事件
            $('.financial-row').click(function() {
                const index = $(this).data('financial-index');
                const $row = $(this);
                const $descriptionRow = $(this).next('.financial-description-row');
                const $description = $(`#financial-desc-${index}`);
                
                // 切换展开状态
                if ($row.hasClass('expanded')) {
                    $row.removeClass('expanded');
                    $descriptionRow.removeClass('show');
                    $description.removeClass('show');
                } else {
                    // 关闭其他展开的行
                    $('.financial-row').removeClass('expanded');
                    $('.financial-description-row').removeClass('show');
                    $('.financial-description').removeClass('show');
                    
                    // 展开当前行
                    $row.addClass('expanded');
                    $descriptionRow.addClass('show');
                    $description.addClass('show');
                }
            });
        } else {
            $('#financialTable tbody').html('<tr><td colspan="2" class="no-data">暂无财务数据</td></tr>');
        }
        
        // 显示机构持股信息
        this.displayInstitutionalData(institutionalData, stockCode);
    },
    

    
    // 显示机构持股信息
    displayInstitutionalData: function(institutionalData, stockCode) {
        // 判断是否为A股（6位数字代码）
        const isAShare = /^\d{6}$/.test(stockCode);
        
        if (isAShare) {
            // 如果是A股，隐藏机构持股区域
            $('#institutionalSection').hide();
            return;
        }
        
        // 如果不是A股，显示机构持股区域
        $('#institutionalSection').show();
        
        if (institutionalData && institutionalData.length > 0) {
            let html = '';
            institutionalData.forEach(function(item) {
                html += `
                    <tr>
                        <td>${item.holder}</td>
                        <td class="format-number">${Utils.formatVolume(item.shares)}</td>
                        <td>${item.date_reported}</td>
                    </tr>
                `;
            });
            $('#institutionalTable tbody').html(html);
        } else {
            $('#institutionalTable tbody').html('<tr><td colspan="3" class="no-data">暂无机构持股数据</td></tr>');
        }
    },
    
    // 显示成功信息
    showSuccess: function(message) {
        $('#successMsg').text(message).show();
        setTimeout(() => {
            $('#successMsg').hide();
        }, 3000);
    },
    
    // 显示错误信息
    showError: function(message) {
        $('#errorMsg').text(message).show();
    },
    
    // 显示趋势分析数据
    displayTrendAnalysis: function(analysisData) {
        // K线形态详细信息
        const patternDetails = {
            '锤子线': {
                title: '锤子线 (Hammer)',
                description: '锤子线是一种看涨反转形态，出现在下跌趋势的底部。它表明虽然空方在交易期间将价格推低，但多方最终将价格拉回，显示出潜在的买盘力量。',
                features: '特征：下影线很长，实体很小，位于K线的上端。下影线至少是实体的2倍，上影线很短或没有。实体可以是阳线或阴线，但阳线更强烈。',
                usage: '使用场景：在下跌趋势中出现时，可能预示着价格即将反转上涨。需要结合成交量确认，放量锤子线信号更强。通常需要后续K线确认反转。'
            },
            '启明星': {
                title: '启明星 (Morning Star)',
                description: '启明星是一种看涨反转形态，由三根K线组成。它象征着黑暗中的希望，预示着下跌趋势的结束和上涨趋势的开始。',
                features: '特征：第一根是大阴线，第二根是小实体（十字星或小阳线/阴线），第三根是大阳线。第二根K线与前一根和后一根都有跳空缺口。',
                usage: '使用场景：在下跌趋势底部出现，预示着强烈的反转信号。形态越标准，信号越强烈。需要后续价格确认突破。'
            },
            '看涨吞没': {
                title: '看涨吞没 (Bullish Engulfing)',
                description: '看涨吞没是一种看涨反转形态，由两根K线组成。它表明多方力量完全压倒空方，预示着趋势的转变。',
                features: '特征：第一根是小阴线，第二根是大阳线完全吞没第一根K线。第二根阳线的开盘价低于前一根阴线的最低价，收盘价高于前一根阴线的最高价。',
                usage: '使用场景：在下跌趋势中出现，预示着价格可能反转上涨。吞没程度越大，信号越强烈。需要结合成交量和其他技术指标确认。'
            },
            '十字星': {
                title: '十字星 (Doji)',
                description: '十字星是一种中性形态，表示多空力量平衡。它表明市场犹豫不决，可能预示着趋势的转折点。',
                features: '特征：开盘价和收盘价相同或非常接近，形成十字形状。上下影线长度可以不同，但实体很小。',
                usage: '使用场景：在趋势中出现时，可能预示着趋势即将改变。在支撑阻力位出现的十字星信号更强。需要后续K线确认方向。'
            },
            '三白兵': {
                title: '三白兵 (Three White Soldiers)',
                description: '三白兵是一种看涨持续形态，由三根连续的大阳线组成。它表明多方力量强劲，趋势将继续向上。',
                features: '特征：三根阳线连续上涨，每根都创新高，实体较大且相近。每根阳线的开盘价都在前一根阳线实体的中点之上。',
                usage: '使用场景：在上升趋势中出现，确认强势上涨趋势。形态越标准，趋势延续性越强。适合追涨操作。'
            },
            '三乌鸦': {
                title: '三乌鸦 (Three Black Crows)',
                description: '三乌鸦是一种看跌持续形态，由三根连续的大阴线组成。它表明空方力量强劲，趋势将继续向下。',
                features: '特征：三根阴线连续下跌，每根都创新低，实体较大且相近。每根阴线的开盘价都在前一根阴线实体的中点之下。',
                usage: '使用场景：在下降趋势中出现，确认强势下跌趋势。形态越标准，趋势延续性越强。适合做空操作。'
            },
            '上吊线': {
                title: '上吊线 (Hanging Man)',
                description: '上吊线是一种看跌反转形态，出现在上涨趋势的顶部。它表明虽然多方在交易期间将价格推高，但空方最终将价格拉回，显示出潜在的卖盘力量。',
                features: '特征：下影线很长，实体很小，位于K线的上端。下影线至少是实体的2倍，上影线很短或没有。实体可以是阳线或阴线。',
                usage: '使用场景：在上涨趋势顶部出现时，可能预示着价格即将反转下跌。需要结合成交量确认，放量上吊线信号更强。通常需要后续K线确认反转。'
            },
            '黄昏星': {
                title: '黄昏星 (Evening Star)',
                description: '黄昏星是一种看跌反转形态，由三根K线组成。它象征着夕阳西下，预示着上涨趋势的结束和下跌趋势的开始。',
                features: '特征：第一根是大阳线，第二根是小实体（十字星或小阳线/阴线），第三根是大阴线。第二根K线与前一根和后一根都有跳空缺口。',
                usage: '使用场景：在上涨趋势顶部出现，预示着强烈的反转信号。形态越标准，信号越强烈。需要后续价格确认突破。'
            },
            '乌云盖顶': {
                title: '乌云盖顶 (Dark Cloud Cover)',
                description: '乌云盖顶是一种看跌反转形态，由两根K线组成。它表明空方力量开始压倒多方，预示着上涨趋势的结束。',
                features: '特征：第一根是大阳线，第二根是大阴线开盘价高于前一根最高价，收盘价低于前一根阳线实体的中点。',
                usage: '使用场景：在上涨趋势中出现，预示着价格可能反转下跌。阴线收盘价越低，信号越强烈。需要结合成交量确认。'
            },
            '刺穿线': {
                title: '刺穿线 (Piercing Line)',
                description: '刺穿线是一种看涨反转形态，由两根K线组成。它表明多方力量开始压倒空方，预示着下跌趋势的结束。',
                features: '特征：第一根是大阴线，第二根是大阳线开盘价低于前一根最低价，收盘价高于前一根阴线实体的中点。',
                usage: '使用场景：在下跌趋势中出现，预示着价格可能反转上涨。阳线收盘价越高，信号越强烈。需要结合成交量确认。'
            },
            '流星线': {
                title: '流星线 (Shooting Star)',
                description: '流星线是一种看跌反转形态，出现在上涨趋势的顶部。它表明虽然多方在交易期间将价格推高，但空方最终将价格拉回，显示出潜在的卖盘力量。',
                features: '特征：上影线很长，实体很小，位于K线的下端。上影线至少是实体的2倍，下影线很短或没有。实体可以是阳线或阴线。',
                usage: '使用场景：在上涨趋势顶部出现时，可能预示着价格即将反转下跌。需要结合成交量确认，放量流星线信号更强。通常需要后续K线确认反转。'
            },
            '倒锤子线': {
                title: '倒锤子线 (Inverted Hammer)',
                description: '倒锤子线是一种看涨反转形态，出现在下跌趋势的底部。它表明多方开始反击，虽然最终被空方压制，但显示出潜在的买盘力量。',
                features: '特征：上影线很长，实体很小，位于K线的下端。上影线至少是实体的2倍，下影线很短或没有。实体可以是阳线或阴线。',
                usage: '使用场景：在下跌趋势底部出现时，可能预示着价格即将反转上涨。需要结合成交量确认，放量倒锤子线信号更强。通常需要后续K线确认反转。'
            },
            '上升三法': {
                title: '上升三法 (Rising Three Methods)',
                description: '上升三法是一种看涨持续形态，由五根K线组成。它表明在强势上涨过程中出现短暂整理，但趋势将继续向上。',
                features: '特征：一根大阳线，三根小K线（通常为阴线），再一根大阳线。三根小K线都在第一根阳线的范围内，最后一根阳线突破整理区间。',
                usage: '使用场景：在上升趋势中出现，确认趋势将继续。整理时间越短，突破越有力，信号越强烈。适合加仓操作。'
            },
            '下降三法': {
                title: '下降三法 (Falling Three Methods)',
                description: '下降三法是一种看跌持续形态，由五根K线组成。它表明在强势下跌过程中出现短暂整理，但趋势将继续向下。',
                features: '特征：一根大阴线，三根小K线（通常为阳线），再一根大阴线。三根小K线都在第一根阴线的范围内，最后一根阴线突破整理区间。',
                usage: '使用场景：在下降趋势中出现，确认趋势将继续。整理时间越短，突破越有力，信号越强烈。适合加仓做空。'
            },
            '跌破支撑长阴线': {
                title: '跌破支撑长阴线',
                description: '这是一种自定义的看跌形态，表示价格跌破重要支撑位。它表明空方力量强劲，支撑位失效，可能继续下跌。',
                features: '特征：大阴线跌破前期支撑位，成交量放大。阴线实体较大，下影线较短。通常伴随恐慌性抛售。',
                usage: '使用场景：确认支撑位失效，可能继续下跌。跌破幅度越大，成交量越大，信号越强烈。需要关注下一个支撑位。'
            }
        };

        // 显示K线形态分析
        let patternsHtml = '';
        analysisData.candlestick_patterns.forEach(function(item, index) {
            const patternDetail = patternDetails[item.pattern] || {
                title: item.pattern,
                description: '暂无详细说明',
                features: '',
                usage: ''
            };
            
            // 只显示“看涨”或“看跌”，不显示强度
            let statusText = item.status;
            if (statusText.includes('看涨')) {
                statusText = '看涨';
            } else if (statusText.includes('看跌')) {
                statusText = '看跌';
            }
            
            patternsHtml += `
                <tr class="pattern-row" data-pattern-index="${index}">
                    <td>${item.pattern}</td>
                    <td class="${item.status_class}">${statusText}</td>
                </tr>
                <tr class="pattern-description-row">
                    <td colspan="2">
                        <div class="pattern-description" id="pattern-desc-${index}">
                            <h5>${patternDetail.title}</h5>
                            <p><strong>描述：</strong>${patternDetail.description}</p>
                            ${patternDetail.features ? `<p><strong>特征：</strong>${patternDetail.features.replace('特征：', '')}</p>` : ''}
                            ${patternDetail.usage ? `<div class="usage"><strong>使用场景：</strong>${patternDetail.usage.replace('使用场景：', '')}</div>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        });
        $('#candlestickPatternsTable tbody').html(patternsHtml);
        
        // 绑定点击事件
        $('.pattern-row').click(function() {
            const index = $(this).data('pattern-index');
            const $row = $(this);
            const $descriptionRow = $(this).next('.pattern-description-row');
            const $description = $(`#pattern-desc-${index}`);
            
            // 切换展开状态
            if ($row.hasClass('expanded')) {
                $row.removeClass('expanded');
                $descriptionRow.removeClass('show');
                $description.removeClass('show');
            } else {
                // 关闭其他展开的行
                $('.pattern-row').removeClass('expanded');
                $('.pattern-description-row').removeClass('show');
                $('.pattern-description').removeClass('show');
                
                // 展开当前行
                $row.addClass('expanded');
                $descriptionRow.addClass('show');
                $description.addClass('show');
            }
        });
        
        // 技术指标详细信息
        const technicalIndicatorDetails = {
            'MA趋势': {
                description: '通过价格与特定周期移动平均线（MA20）的位置关系，判断中期趋势方向的基础指标',
                calculation: '当前价格 > MA20 → 看涨；当前价格 < MA20 → 看跌',
                interpretation: '移动平均线（MA）是某段时间内收盘价的算术平均值（MA20 即 20 个交易日收盘价的均值）'
            },
            'MA5vsMA20': {
                description: '比较短期移动平均线(MA5)与中期移动平均线(MA20)的关系。',
                calculation: 'MA5 > MA20 → 短期看涨；MA5 <MA20 → 短期看跌',
                interpretation: '单根交叉信号可靠性低，需结合价格方向（如 MA5 上穿 MA20 时，价格同步上涨更有效）'
            },
            'MA20vsMA50': {
                description: '比较中期移动平均线(MA20)与长期移动平均线(MA50)的关系。',
                calculation: 'MA20 > MA50 → 中期看涨；MA20 < MA50 → 中期看跌',
                interpretation: '用于确认趋势的 “级联性”：若 MA20 上穿 MA50（“中期金叉”），且 MA5 已上穿 MA20，形成 “多头排列”（MA5>MA20>MA50），则长期、中期、短期趋势一致，上涨动能强；反之 “空头排列” 则下跌动能强。'
            },
            'MACD': {
                title: 'MACD指标 (Moving Average Convergence Divergence)',
                description: 'MACD是一种趋势跟踪指标，通过快慢移动平均线的差值来判断趋势。',
                calculation: 'MACD = 快线EMA(12) - 慢线EMA(26)\n信号线 = EMA(MACD, 9)',
                interpretation: 'MACD线在信号线之上表示看涨，之下表示看跌。MACD柱状图的变化反映趋势的强弱。'
            },
            'RSI': {
                title: '相对强弱指数 (Relative Strength Index)',
                description: 'RSI是一种动量指标，用于衡量价格变动的速度和幅度。',
                calculation: 'RSI = 100 - (100 / (1 + RS))\nRS = 平均上涨点数 / 平均下跌点数',
                interpretation: 'RSI > 70表示超买，< 30表示超卖。RSI在50附近表示中性，可用于判断买卖时机。'
            },
            '布林带': {
                title: '布林带 (Bollinger Bands)',
                description: '布林带由三条线组成，用于衡量价格的波动性和相对位置。',
                calculation: '中轨 = 20日移动平均线\n上轨 = 中轨 + 2×标准差\n下轨 = 中轨 - 2×标准差',
                interpretation: '价格触及上轨可能超买，触及下轨可能超卖。布林带收窄表示波动性降低，可能即将突破。'
            },
            '成交量': {
                title: '成交量分析 (Volume Analysis)',
                description: '通过比较当前成交量与平均成交量来判断市场活跃度。',
                calculation: '当前成交量 > 1.5×平均成交量 = 放量\n当前成交量 < 0.5×平均成交量 = 缩量',
                interpretation: '放量通常表示市场参与度高，趋势可信度强。缩量可能表示市场观望，趋势可能减弱。'
            },
            '动量': {
                title: '价格动量 (Price Momentum)',
                description: '动量指标衡量价格变化的速度，用于判断趋势的强度。',
                calculation: '动量 = 当前价格 - N日前价格\n通常N=10',
                interpretation: '正动量表示价格上涨趋势，负动量表示下跌趋势。动量越大，趋势越强。'
            },
            '变化率': {
                title: '价格变化率 (Rate of Change)',
                description: 'ROC衡量价格相对于过去某个时期的变化百分比。',
                calculation: 'ROC = ((当前价格 - N日前价格) / N日前价格) × 100%',
                interpretation: 'ROC > 0表示价格上涨，< 0表示下跌。ROC的斜率反映价格变化的速度。'
            },
            'OBV能量': {
                title: '能量潮指标 (On-Balance Volume)',
                description: 'OBV通过成交量来确认价格趋势，反映资金流向。',
                calculation: '价格上涨时OBV增加，下跌时OBV减少\nOBV = 前一日OBV ± 当日成交量',
                interpretation: 'OBV与价格同向变化表示趋势确认，背离表示趋势可能反转。OBV领先价格变化。'
            },
            'ADX趋势强度': {
                title: '平均趋向指数 (Average Directional Index)',
                description: 'ADX衡量趋势的强度，不指示方向，只表示趋势的强弱。',
                calculation: 'ADX基于+DI和-DI计算得出\nADX > 25表示强趋势',
                interpretation: 'ADX > 25表示趋势明确，< 20表示无趋势或震荡。ADX越高，趋势越可靠。'
            },
            'KDJ': {
                title: 'KDJ随机指标 (Stochastic Oscillator)',
                description: 'KDJ是一种动量指标，用于判断超买超卖状态。',
                calculation: 'K = 100 × (C - L) / (H - L)\nD = SMA(K, 3)\nJ = 3K - 2D',
                interpretation: 'K、D > 80表示超买，< 20表示超卖。K线上穿D线为买入信号，下穿为卖出信号。'
            },
            'ROC拐点': {
                title: 'ROC拐点分析 (ROC Inflection Point)',
                description: '通过ROC的变化趋势来判断价格动量的拐点。',
                calculation: '连续三期ROC变化趋势分析\n加速/减速/震荡',
                interpretation: 'ROC加速表示价格上涨动力增强，减速表示动力减弱。拐点可能预示趋势变化。'
            },
            '威廉指标': {
                title: '威廉指标 (Williams %R)',
                description: '威廉指标是一种超买超卖指标，类似于RSI但计算方式不同。',
                calculation: '%R = -100 × (最高价 - 收盘价) / (最高价 - 最低价)',
                interpretation: '%R > -20表示超买，< -80表示超卖。威廉指标在极值区域的反转信号较强。'
            },
            'CCI': {
                title: '商品通道指数 (Commodity Channel Index)',
                description: 'CCI衡量价格偏离其移动平均线的程度。',
                calculation: 'CCI = (典型价格 - 典型价格移动平均) / (0.015 × 平均偏差)',
                interpretation: 'CCI > 100表示超买，< -100表示超卖。CCI在零线附近表示价格接近移动平均线。'
            },
            'HT_DCPERIOD': {
                title: 'HT_DCPERIOD (希尔伯特变换主导周期长度)',
                description: '从价格序列中提取 “主导周期”—— 即当前价格波动中最显著、最具影响力的周期长度。',
                interpretation: '价格波动本质上是多个不同周期（如短周期 5 天、中周期 30 天、长周期 120 天）叠加的结果。'
            },
            'HT_DCPHASE': {
                title: 'HT_DCPHASE (希尔伯特变换主导周期相位)',
                description: '衡量当前价格在 “主导周期” 中的具体位置，反映价格处于周期的 “上升段” 还是 “下降段”。相位角以 “角度” 为单位（0°-360°），对应周期的完整循环（0° 为起点，360° 为终点，等同于 0°）',
                interpretation: '0°：周期起点（通常对应价格底部）；90°：上升中期（价格加速上涨）；180°：周期中点（通常对应价格顶部）。270°：下降中期（价格加速下跌）；360°：周期终点（回到底部，等同于 0°）。'
            },
            'HT_TRENDMODE': {
                title: 'HT_TRENDMODE (希尔伯特变换主导周期趋势)',
                description: '判断当前趋势模式（有趋势 / 无趋势）'
            }
        };

        // 显示技术指标分析
        let indicatorsHtml = '';
        analysisData.technical_indicators.forEach(function(item, index) {
            let indicatorName = item.indicator;
            if (indicatorName === 'HT_DCPERIOD') {
                indicatorName = '主导周期长度';
            } else if (indicatorName === 'HT_DCPHASE') {
                indicatorName = '主导周期相位';
            } else if (indicatorName === 'HT_TRENDMODE') {
                indicatorName = '主导周期趋势';
            }
            const indicatorDetail = technicalIndicatorDetails[item.indicator] || {
                title: item.indicator,
                description: '暂无详细说明',
                calculation: '',
                interpretation: ''
            };
            
            indicatorsHtml += `
                <tr class="indicator-row" data-indicator-index="${index}">
                    <td>${indicatorName}</td>
                    <td class="${item.signal_class}">${item.signal}</td>
                </tr>
                <tr class="indicator-description-row">
                    <td colspan="2">
                        <div class="indicator-description" id="indicator-desc-${index}">
                            <h5>${indicatorDetail.title}</h5>
                            <p><strong>描述：</strong>${indicatorDetail.description}</p>
                            ${indicatorDetail.calculation ? `<p><strong>计算方法：</strong>${indicatorDetail.calculation}</p>` : ''}
                            ${indicatorDetail.interpretation ? `<div class="interpretation"><strong>解读说明：</strong>${indicatorDetail.interpretation}</div>` : ''}
                        </div>
                    </td>
                </tr>
            `;
        });
        $('#technicalIndicatorsTable tbody').html(indicatorsHtml);
        
        // 绑定技术指标点击事件
        $('.indicator-row').click(function() {
            const index = $(this).data('indicator-index');
            const $row = $(this);
            const $descriptionRow = $(this).next('.indicator-description-row');
            const $description = $(`#indicator-desc-${index}`);
            
            // 切换展开状态
            if ($row.hasClass('expanded')) {
                $row.removeClass('expanded');
                $descriptionRow.removeClass('show');
                $description.removeClass('show');
            } else {
                // 关闭其他展开的行
                $('.indicator-row').removeClass('expanded');
                $('.indicator-description-row').removeClass('show');
                $('.indicator-description').removeClass('show');
                
                // 展开当前行
                $row.addClass('expanded');
                $descriptionRow.addClass('show');
                $description.addClass('show');
            }
        });
        
        // 显示支撑阻力分析
        let supportResistanceHtml = '';
        analysisData.support_resistance.forEach(function(item) {
            supportResistanceHtml += `
                <tr>
                    <td>${item.type}</td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td class="${item.strength_class}">${item.strength}</td>
                    <td>${item.touches}</td>
                    <td>${item.distance}</td>
                </tr>
            `;
        });
        $('#supportResistanceTable tbody').html(supportResistanceHtml);
        
        // 显示所有支撑阻力位
        let allLevelsHtml = '';
        analysisData.all_levels.forEach(function(item) {
            allLevelsHtml += `
                <tr>
                    <td>${item.type}</td>
                    <td>$${item.price.toFixed(2)}</td>
                    <td class="${item.strength_class}">${item.strength}</td>
                    <td>${item.touches}</td>
                    <td>${item.distance}</td>
                </tr>
            `;
        });
        $('#allLevelsTable tbody').html(allLevelsHtml);
        
        // 显示综合趋势判断结论
        $('#trendConclusion').text(analysisData.trend_conclusion);
        
        // 优化详细分析总结分段渲染
        const summary = analysisData.detailed_summary || '';
        let summaryHtml = '';
        summary.split('\n').forEach(line => {
            if (line.startsWith('【K线形态分析】')) {
                summaryHtml += `<div style="margin-bottom:6px;"><span style="font-weight:bold;color:#2e8b57;">K线形态分析：</span>${line.replace('【K线形态分析】','')}</div>`;
            } else if (line.startsWith('【主导周期解读】')) {
                summaryHtml += `<div style="margin-bottom:6px;"><span style="font-weight:bold;color:#1e90ff;">主导周期解读：</span>${line.replace('【主导周期解读】','')}</div>`;
            } else if (line.startsWith('【技术指标分析】')) {
                summaryHtml += `<div style="margin-bottom:6px;"><span style="font-weight:bold;">技术指标分析：</span>${line.replace('【技术指标分析】','')}</div>`;
            } else if (line.startsWith('【支撑阻力分析】')) {
                summaryHtml += `<div style="margin-bottom:6px;"><span style="font-weight:bold;color:#ff8c00;">支撑阻力分析：</span>${line.replace('【支撑阻力分析】','')}</div>`;
            } else if (line.startsWith('【风险提示】')) {
                summaryHtml += `<div style="margin-bottom:6px;"><span style="font-weight:bold;color:#d32f2f;">风险提示：</span>${line.replace('【风险提示】','')}</div>`;
            } else if (line.trim() !== '') {
                summaryHtml += `<div style="margin-bottom:6px;">${line}</div>`;
            }
        });
        $('#detailedSummary').html(summaryHtml);
        
        // 显示趋势分析内容
        $('#trendAnalysisContent').show();
    },
    
    // 隐藏趋势分析
    hideTrendAnalysis: function() {
        $('#trendAnalysisContent').hide();
    },
    
    // 显示趋势分析加载状态
    showTrendAnalysisLoading: function() {
        $('#trendAnalysisLoading').show();
        $('#trendAnalysisContent').hide();
    },
    
    // 隐藏趋势分析加载状态
    hideTrendAnalysisLoading: function() {
        $('#trendAnalysisLoading').hide();
    }
}; 