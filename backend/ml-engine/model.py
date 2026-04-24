import numpy as np
import pandas as pd
from sklearn.ensemble import RandomForestClassifier, GradientBoostingClassifier, ExtraTreesClassifier, StackingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.model_selection import train_test_split, StratifiedKFold, cross_val_score
from sklearn.preprocessing import StandardScaler
from sklearn.pipeline import Pipeline
from sklearn.metrics import classification_report, accuracy_score
import joblib
import os
from dotenv import load_dotenv

load_dotenv()

# ── Load dataset ──────────────────────────────────────────────────────────────
DATA_PATH = os.path.join(os.getenv("DATA_DIR", "."), "uttarakhand_dataset.csv")
df = pd.read_csv(DATA_PATH)
print(f"Raw shape: {df.shape}")

# ── Clean: drop NODATA rows (elevation = -32768) ──────────────────────────────
df = df[df["elevation"] != -32768].copy()
df = df[(df["clay"] > 0) & (df["sand"] > 0) & (df["silt"] > 0)].copy()
df = df.dropna()
print(f"After cleaning: {df.shape}")

# ── Feature engineering ───────────────────────────────────────────────────────
# Convert river_dist from meters to km
df["river_dist_km"] = df["river_dist"] / 1000.0

# Encode terrain
terrain_map = {"plains": 0, "hilly": 1, "mountain": 2}
df["terrain_enc"] = df["terrain"].map(terrain_map)

# Slope proxy from elevation + terrain
df["slope_proxy"] = df["terrain_enc"] * 10 + df["elevation"] / 500

# Soil texture index: ideal loam = clay~30, silt~40
df["soil_texture_idx"] = 1 - (np.abs(df["clay"] - 30) + np.abs(df["silt"] - 40)) / 100

# Rainfall proxy: orographic — mid-elevation gets most rain
df["rainfall_proxy"] = np.clip(1400 - (df["elevation"] - 1000) ** 2 / 3000, 300, 2500)

# Log distance to water (reduces skew)
df["log_river_dist"] = np.log1p(df["river_dist_km"])

# Interaction features
df["water_rain"] = df["rainfall_proxy"] / (df["river_dist_km"] + 1)
df["elev_slope"] = df["elevation"] * df["slope_proxy"] / 10000

# ── Rule-based suitability score → labels ────────────────────────────────────
def score_row(row):
    s = 0.0
    # Elevation
    e = row["elevation"]
    s += 3.0 if e < 800 else (2.5 if e < 1200 else (1.5 if e < 1800 else (0.5 if e < 2500 else 0.0)))
    # Terrain
    s += {"plains": 3.0, "hilly": 1.5, "mountain": 0.0}.get(row["terrain"], 0)
    # Slope proxy
    sp = row["slope_proxy"]
    s += 2.0 if sp < 5 else (1.0 if sp < 15 else 0.0)
    # Soil texture
    s += row["soil_texture_idx"] * 2.5
    # Distance to water
    d = row["river_dist_km"]
    s += 2.5 if d < 2 else (2.0 if d < 5 else (1.0 if d < 10 else (0.3 if d < 20 else 0.0)))
    # Rainfall proxy
    r = row["rainfall_proxy"]
    s += 2.0 if 800 < r < 1600 else (1.0 if 600 < r < 2000 else 0.0)
    return s

df["score"] = df.apply(score_row, axis=1)
df["score"] += np.random.normal(0, 0.5, len(df))   # small noise

p33 = np.percentile(df["score"], 33)
p66 = np.percentile(df["score"], 66)
df["label"] = np.where(df["score"] >= p66, 2, np.where(df["score"] >= p33, 1, 0))

print(f"Labels — Low: {(df['label']==0).sum()}, Medium: {(df['label']==1).sum()}, High: {(df['label']==2).sum()}")

# ── Feature matrix ────────────────────────────────────────────────────────────
FEATURE_COLS = [
    "lat", "lon", "elevation", "clay", "sand", "silt",
    "terrain_enc", "slope_proxy", "soil_texture_idx",
    "river_dist_km", "log_river_dist",
    "rainfall_proxy", "water_rain", "elev_slope"
]

X = df[FEATURE_COLS]
y = df["label"]

X_train, X_test, y_train, y_test = train_test_split(
    X, y, test_size=0.2, stratify=y, random_state=42
)
print(f"Train: {X_train.shape}, Test: {X_test.shape}")

# ── Base learners ─────────────────────────────────────────────────────────────
rf = RandomForestClassifier(n_estimators=300, max_depth=20, min_samples_leaf=2,
                             n_jobs=-1, random_state=42)
gb = GradientBoostingClassifier(n_estimators=200, learning_rate=0.08,
                                 max_depth=5, random_state=42)
et = ExtraTreesClassifier(n_estimators=300, n_jobs=-1, random_state=42)

# Quick CV check on RF
cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
rf_cv = cross_val_score(rf, X_train, y_train, cv=cv, scoring="accuracy", n_jobs=-1)
print(f"RF CV accuracy: {rf_cv.mean():.4f} ± {rf_cv.std():.4f}")

# ── Stacking ensemble ─────────────────────────────────────────────────────────
stack = StackingClassifier(
    estimators=[("rf", rf), ("gb", gb), ("et", et)],
    final_estimator=Pipeline([
        ("scaler", StandardScaler()),
        ("lr", LogisticRegression(C=1.0, max_iter=1000, random_state=42)),
    ]),
    cv=5,
    passthrough=True,
    n_jobs=-1,
)

stack.fit(X_train, y_train)
y_pred = stack.predict(X_test)

print(f"\nStacked Ensemble Test Accuracy: {accuracy_score(y_test, y_pred):.4f}")
print(classification_report(y_test, y_pred, target_names=["Low", "Medium", "High"]))

# ── Save ──────────────────────────────────────────────────────────────────────
joblib.dump({"model": stack, "features": FEATURE_COLS}, os.getenv("MODEL_PATH", "farm_model.pkl"))
print("Saved -> " + os.getenv('MODEL_PATH', 'farm_model.pkl'))
