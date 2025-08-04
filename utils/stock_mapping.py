"""
股票映射模块
管理股票代码和名称的对应关系
"""

import json
import os

class StockMapping:
    """股票映射类"""
    
    def __init__(self, mapping_file='stock_mapping.json'):
        """
        初始化股票映射
        
        Args:
            mapping_file (str): 映射文件路径
        """
        self.mapping_file = mapping_file
        self.stock_map = self._load_mapping()
    
    def _load_mapping(self):
        """加载股票映射数据"""
        try:
            if os.path.exists(self.mapping_file):
                with open(self.mapping_file, 'r', encoding='utf-8') as f:
                    return json.load(f)
            else:
                # 如果文件不存在，返回默认映射
                return self._get_default_mapping()
        except Exception as e:
            print(f"加载股票映射文件失败: {e}")
            return self._get_default_mapping()
    
    def _get_default_mapping(self):
        """获取默认的股票映射"""
        return {
            "603126": "中材节能",
            "300133": "华策影视",
            "600598": "北大荒",
            "000899": "赣能股份",
            "600895": "张江高科",
            "000786": "北新建材",
            "003035": "南网能源",
            "000753": "漳州发展",
            "600051": "宁波联合",
            "600030": "中信证券",
            "601878": "浙商证券",
            "002756": "永兴材料",
            "002643": "万润",
            "002640": "跨境通",
            "002865": "钧达股份",
            "603533": "掌阅科技",
            "000100": "TCL科技",
            "603260": "合盛硅业"
        }
    
    def get_stock_name(self, stock_code):
        """
        根据股票代码获取股票名称
        """
        stock = self.stock_map.get(stock_code)
        if isinstance(stock, dict):
            return stock.get('name', stock_code)
        return stock or stock_code
    
    def get_stock_name_or_default(self, stock_code, default_value='未知'):
        stock = self.stock_map.get(stock_code)
        if isinstance(stock, dict):
            return stock.get('name', default_value)
        return stock or default_value
    
    def has_stock(self, stock_code):
        return stock_code in self.stock_map
    
    def get_all_stock_codes(self):
        return list(self.stock_map.keys())
    
    def get_all_stocks(self):
        result = []
        for code, value in self.stock_map.items():
            if isinstance(value, dict):
                enable_batch = value.get('enable_batch', 't')
                enable_batch_bool = (enable_batch == 't')
                result.append({
                    'code': code,
                    'name': value.get('name', code),
                    'enable_batch': enable_batch_bool
                })
            else:
                result.append({'code': code, 'name': value, 'enable_batch': True})
        return result
    
    def format_stock_display(self, stock_code):
        name = self.get_stock_name(stock_code)
        return f"{stock_code} {name}" if name != stock_code else stock_code
    
    def reload_mapping(self):
        """重新加载映射数据"""
        self.stock_map = self._load_mapping()
    
    def update_mapping(self, stock_code, stock_name):
        """
        更新股票映射
        
        Args:
            stock_code (str): 股票代码
            stock_name (str): 股票名称
        """
        self.stock_map[stock_code] = stock_name
        self._save_mapping()
    
    def _save_mapping(self):
        """保存映射数据到文件"""
        try:
            with open(self.mapping_file, 'w', encoding='utf-8') as f:
                json.dump(self.stock_map, f, ensure_ascii=False, indent=2)
        except Exception as e:
            print(f"保存股票映射文件失败: {e}")

# 创建全局实例
stock_mapping = StockMapping() 