"""Makes the demo family's photos on this Mac with Z-Image-Turbo. Every person is invented.

Run: ~/.local/share/uv/tools/mflux/bin/python photos/make.py [name ...]
"""
import sys
from pathlib import Path

from mflux.models.common.config import ModelConfig
from mflux.models.z_image import ZImage

OUT = Path(__file__).parent
CAMERA = "candid photograph, natural light, 50mm lens, realistic skin texture, true to life colours, no text, no watermark"

# name: (width, height, seed, description)
SHOTS = {
    "tara": (1280, 720, 11, "television newsreader, a calm warm Indian woman around 30 with shoulder length black hair, small gold earrings, deep teal saree, seated at a sleek news desk with hands folded on it, gentle smile, looking at the camera, modern dim blue TV studio with soft bokeh lights behind, she sits left of centre with empty space on the right, professional broadcast photography"),
    "family": (1280, 832, 21, "family portrait of an affluent Indian family of seven on the front steps of a large house: a silver haired grandmother in a cream saree, a stern grey haired father with rimless glasses, a graceful mother in a maroon saree, two grown sons, a daughter in law and a young woman, festive evening, everyone relaxed and smiling"),
    "arrival": (1216, 832, 31, "a smiling Indian man around 32 with short black hair and a beard, pulling a suitcase out of a green and yellow auto rickshaw at the tall iron gate of a grand house, evening, newspaper photograph, wide shot"),
    "roti": (1024, 768, 41, "close up of a badly shaped homemade roti on a steel plate, shaped oddly like a map, flour dusted kitchen counter, a hand holding the plate, warm kitchen light"),
    "marathon": (1024, 768, 51, "a tired happy Indian woman around 30 in a running t-shirt holding up a finisher medal, road race finish line with blurred runners behind, early morning"),
    "letters": (1024, 768, 61, "wrinkled hands of an elderly Indian woman opening an old tin box full of yellowed handwritten letters tied with thread, on a cotton bedsheet, window light"),
    "glasses": (1024, 768, 71, "a grey haired Indian father in a kurta searching under sofa cushions in a living room, while his spectacles are pushed up on top of his own head, amusing family moment"),
}

if __name__ == "__main__":
    model = ZImage(model_config=ModelConfig.z_image_turbo(), model_path="filipstrand/Z-Image-Turbo-mflux-4bit")
    for name in sys.argv[1:] or SHOTS:
        width, height, seed, subject = SHOTS[name]
        image = model.generate_image(seed=seed, prompt=f"{subject}. {CAMERA}", num_inference_steps=9, width=width, height=height)
        image.save(path=str(OUT / f"{name}.png"), overwrite=True)
        (OUT / "web").mkdir(exist_ok=True)
        image.image.convert("RGB").save(OUT / "web" / f"{name}.jpg", quality=86)
        print("saved", name, flush=True)
