import numpy as np

TERRAIN_MAP = {"plains": 0, "hilly": 1, "mountain": 2}

class FeatureEngineer:
    """Contains business logic for deriving advanced ML features from raw coordinates."""

    @staticmethod
    def infer_terrain(elevation):
        if elevation < 500: 
            return "plains"
        if elevation < 1500: 
            return "hilly"
        return "mountain"

    @staticmethod
    def derive(lat, lon, elevation, clay=30.0, sand=30.0, silt=40.0, river_dist_m=None, terrain=None):
        if river_dist_m is None:
            river_dist_m = float(np.clip(5000 + elevation * 2, 500, 40000))
        if terrain is None:
            terrain = FeatureEngineer.infer_terrain(elevation)

        terrain_enc = TERRAIN_MAP.get(terrain, 0)
        slope_proxy = terrain_enc * 10 + elevation / 500
        soil_texture_idx = 1 - (abs(clay - 30) + abs(silt - 40)) / 100
        rainfall_proxy = float(np.clip(1400 - (elevation - 1000) ** 2 / 3000, 300, 2500))
        river_dist_km = river_dist_m / 1000.0
        log_river_dist = float(np.log1p(river_dist_km))
        water_rain = rainfall_proxy / (river_dist_km + 1)
        elev_slope = elevation * slope_proxy / 10000

        return {
            "lat": lat, "lon": lon, "elevation": elevation,
            "clay": clay, "sand": sand, "silt": silt,
            "terrain_enc": terrain_enc, "slope_proxy": slope_proxy,
            "soil_texture_idx": soil_texture_idx,
            "river_dist_km": river_dist_km, "log_river_dist": log_river_dist,
            "rainfall_proxy": rainfall_proxy,
            "water_rain": water_rain, "elev_slope": elev_slope,
            "_terrain": terrain, "_river_dist_km": river_dist_km,
        }
