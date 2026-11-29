from .models import BrandDataset

PRESET_BRANDS = [BrandDataset.model_validate(brand) for brand in [
    {
        "id": "auraskin",
        "name": "AuraSkin India",
        "category": "D2C Skincare",
        "baseOrganicRevenue": 4500000,
        "channels": [
            {
                "id": "meta",
                "name": "Meta Ads",
                "color": "#3b82f6",
                "decay": 0.25,
                "currentSpend": 2600000,
                "vMax": 6200000,
                "gamma": 1350000,
                "alpha": 1.8
            },
            {
                "id": "search",
                "name": "Google Search",
                "color": "#10b981",
                "decay": 0.1,
                "currentSpend": 1200000,
                "vMax": 4800000,
                "gamma": 1150000,
                "alpha": 1.6
            },
            {
                "id": "youtube",
                "name": "YouTube Creators",
                "color": "#f43f5e",
                "decay": 0.65,
                "currentSpend": 800000,
                "vMax": 5500000,
                "gamma": 1500000,
                "alpha": 1.7
            },
            {
                "id": "qcomm",
                "name": "Quick-Commerce (Blinkit/Zepto)",
                "color": "#f59e0b",
                "decay": 0.15,
                "currentSpend": 400000,
                "vMax": 3600000,
                "gamma": 950000,
                "alpha": 1.75
            }
        ]
    },
    {
        "id": "voltkicks",
        "name": "VoltKicks India",
        "category": "D2C Sneakers",
        "baseOrganicRevenue": 6000000,
        "channels": [
            {
                "id": "meta",
                "name": "Meta Ads",
                "color": "#3b82f6",
                "decay": 0.25,
                "currentSpend": 3800000,
                "vMax": 9000000,
                "gamma": 2100000,
                "alpha": 1.75
            },
            {
                "id": "search",
                "name": "Google Search",
                "color": "#10b981",
                "decay": 0.1,
                "currentSpend": 2400000,
                "vMax": 7200000,
                "gamma": 1600000,
                "alpha": 1.65
            },
            {
                "id": "youtube",
                "name": "YouTube Creators",
                "color": "#f43f5e",
                "decay": 0.65,
                "currentSpend": 1100000,
                "vMax": 8500000,
                "gamma": 2400000,
                "alpha": 1.7
            },
            {
                "id": "qcomm",
                "name": "Quick-Commerce (Blinkit/Zepto)",
                "color": "#f59e0b",
                "decay": 0.15,
                "currentSpend": 700000,
                "vMax": 5800000,
                "gamma": 1500000,
                "alpha": 1.8
            }
        ]
    }
]]
