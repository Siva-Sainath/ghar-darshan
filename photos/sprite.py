"""Draws candidate looks for the illustrated anchor. Run with the mflux Python, from the repo root."""
from pathlib import Path

from mflux.models.common.config import ModelConfig
from mflux.models.z_image import ZImage

OUT = Path(__file__).parent / "sprite"
BASE = ("front facing waist up portrait of one cute but refined Indian woman television newsreader character, symmetrical face, "
        "mouth closed with a small smile, eyes open looking at viewer, black hair in a neat low bun, small gold jhumka earrings, tiny red bindi, "
        "deep teal saree with gold border, hands not visible, centred, plain flat solid pale grey background, no text")
STYLES = {
    "flat": "clean modern 2D vector illustration, flat colours, crisp smooth outlines, soft cel shading",
    "anime": "high quality 2D anime visual novel character sprite, soft cel shading, clean line art",
}

if __name__ == "__main__":
    OUT.mkdir(exist_ok=True)
    model = ZImage(model_config=ModelConfig.z_image_turbo(), model_path="filipstrand/Z-Image-Turbo-mflux-4bit")
    for name, style in STYLES.items():
        image = model.generate_image(seed=7, prompt=f"{BASE}, {style}", num_inference_steps=8, width=768, height=896)
        image.image.convert("RGB").save(OUT / f"{name}.png")
        print("saved", name, flush=True)
