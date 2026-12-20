"""Kesim rehberi görselleri: public/images/stiller/<stil-id>.webp

Yerel Z-Image-Turbo modeliyle (Apache 2.0) üretir, 12 GB ekran kartı yeter.
Kurulum: torch (CUDA), diffusers, transformers, accelerate, pillow
Model:   huggingface.co/Tongyi-MAI/Z-Image-Turbo

Kullanım:
  python scripts/render_styles.py <model-klasörü> <çıktı-klasörü> [--ids low-fade,sakal] [--seeds 1,2,3]
Birden çok tohum dener, en iyisi elle seçilip <stil-id>.webp adıyla kopyalanır.
"""
import argparse
import gc
from pathlib import Path

import torch
from diffusers import ZImagePipeline

SIZE = (1024, 1536)  # 2:3, sitedeki kadrajla aynı

# Saç önde: yan profil, siyah saç, açık ten, koyu fon; saçın kenarını arkadan gelen ışık ayırır
LOOK = (
    "Ultra-detailed professional barbershop lookbook photograph, strict side profile view facing right, head and shoulders. "
    "A handsome Caucasian man of Mediterranean Turkish appearance in his late twenties, fair white skin, strong straight nose, jet black hair, calm expression, eyes open, plain black crew-neck t-shirt. {cut} "
    "The haircut is the hero of the image: tack-sharp focus on the hair, every individual strand clearly visible, precise clean edges around the ear, temple and nape. "
    "Dark charcoal seamless studio background. Soft key light from the side (light source outside the frame, nothing in the background), crisp cool-neutral rim light outlining the top and back of the hair, "
    "glossy highlights on the black hair so its texture stays readable, high contrast, natural skin texture with pores, neutral white balance. "
    "85mm lens, f/8, medium format camera, empty space above the head, no text, no logo, no studio equipment visible."
)
CUTS = {
    "low-fade": "Haircut: classic low taper fade. Plenty of dark black hair on the sides of the head, the sides cut short with scissors to about one centimeter and fully dark above and around the ear, the hair gets shorter only at the very bottom edge: a small soft skin fade just at the sideburn and along the lower nape hairline. The top is medium length black hair combed up and slightly back off the forehead with natural texture, forehead fully visible. Clean-shaven face.",
    "skin-fade": "Haircut: high-contrast mid skin fade. The sides and back are shaved completely to bare skin from the temple level down, blending sharply upward into thick voluminous textured black hair on top, styled up and back in a messy quiff. Short neat black stubble.",
    "textured-crop": "Haircut: textured French crop. Short choppy layered black hair on top, pushed forward, with a short blunt fringe falling straight across the upper forehead, strongly separated matte piecey texture, short faded sides. Clean-shaven face.",
    "buzz-cut": "Haircut: true military buzz cut. The entire head, top included, is clipped with clippers to the same extremely short 3 millimeter stubble length, so the round shape of the skull is clearly visible, no volume and no styling on top, crisp squared lined-up hairline at the forehead and temple, the nape softly tapered to skin. Light stubble.",
    "side-part": "Haircut: Mad Men Don Draper style classic side part, a conservative 1960s businessman haircut. Full head of thick black hair, neatly combed sideways and back from a sharp straight parting line, glossy with pomade, visible comb lines. The sides are full and dark, longer scissor-cut hair lying flat and covering the area above and around the ear, the hair at the back of the neck short and neat. Clean-shaven face.",
    "sakal": "Grooming: sculpted full beard. A dense, medium length, perfectly shaped jet black beard with razor-sharp cheek line and neckline, individual beard hairs clearly visible, trimmed moustache, connected to short faded black hair. The beard is the hero of the image, sharp focus on the beard.",
}


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("model")
    ap.add_argument("out", type=Path)
    ap.add_argument("--ids", default=",".join(CUTS))
    ap.add_argument("--seeds", default="1,2,3")
    a = ap.parse_args()
    a.out.mkdir(parents=True, exist_ok=True)
    ids = a.ids.split(",")

    # 12 GB'a sığsın diye önce yalnızca metin kodlayıcı, sonra yalnızca görsel modeli karttadır
    pipe = ZImagePipeline.from_pretrained(a.model, transformer=None, vae=None, torch_dtype=torch.bfloat16).to("cuda")
    with torch.no_grad():
        embeds = {i: [e.cpu() for e in pipe.encode_prompt(LOOK.format(cut=CUTS[i]), device="cuda", do_classifier_free_guidance=False)[0]] for i in ids}
    del pipe
    gc.collect()
    torch.cuda.empty_cache()

    pipe = ZImagePipeline.from_pretrained(a.model, text_encoder=None, tokenizer=None, torch_dtype=torch.bfloat16)
    pipe.transformer.enable_group_offload(onload_device=torch.device("cuda"), offload_device=torch.device("cpu"), offload_type="block_level", num_blocks_per_group=4)
    pipe.vae.to("cuda")
    for i in ids:
        for seed in map(int, a.seeds.split(",")):
            img = pipe(
                prompt=None, prompt_embeds=[e.to("cuda") for e in embeds[i]], width=SIZE[0], height=SIZE[1],
                num_inference_steps=9, guidance_scale=0.0, generator=torch.Generator("cuda").manual_seed(seed),
            ).images[0]
            img.save(a.out / f"{i}-{seed}.png")
            print(i, seed, flush=True)


if __name__ == "__main__":
    main()
