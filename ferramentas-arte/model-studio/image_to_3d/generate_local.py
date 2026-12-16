"""Local, free image-to-3D for the Model Studio, using TripoSR (MIT license) on the local GPU.

    python generate_local.py --image reference.png --output raw.glb --triposr <TripoSR checkout>

Removes the background, rebuilds the object as a mesh with vertex colors and writes it as .glb (Y up, facing +Z).
Prints "PROGRESS <0..1> <message>" lines the Studio server turns into a progress bar.
Weights (~1.7 GB) are downloaded from Hugging Face on the first run into HF_HOME.
"""

import argparse
import sys
import types

import numpy as np
import torch
from PIL import Image

MARCHING_CUBES_RESOLUTION = 256
CHUNK_SIZE = 4096  # smaller chunks keep a 6 GB GPU from running out of memory
FOREGROUND_RATIO = 0.85


def progress(fraction: float, message: str) -> None:
    print(f"PROGRESS {fraction:.2f} {message}", flush=True)


def install_marching_cubes_shim() -> None:
    """TripoSR imports torchmcubes, which needs a CUDA build toolchain; scikit-image does the same job on the CPU.
    torchmcubes returns vertices with the grid axes reversed (TripoSR swaps them back), so the shim reverses too."""
    from skimage.measure import marching_cubes as skimage_marching_cubes

    def marching_cubes(grid: torch.Tensor, threshold: float):
        vertices, faces, _, _ = skimage_marching_cubes(grid.detach().cpu().numpy(), level=threshold)
        vertices = np.ascontiguousarray(vertices[:, ::-1])
        return torch.from_numpy(vertices).float(), torch.from_numpy(faces.astype(np.int64))

    sys.modules["torchmcubes"] = types.SimpleNamespace(marching_cubes=marching_cubes)


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("--image", required=True)
    parser.add_argument("--output", required=True)
    parser.add_argument("--triposr", required=True, help="path to a TripoSR checkout")
    args = parser.parse_args()

    install_marching_cubes_shim()
    sys.path.insert(0, args.triposr)
    import rembg
    import trimesh
    from tsr.system import TSR
    from tsr.utils import remove_background, resize_foreground

    device = "cuda:0" if torch.cuda.is_available() else "cpu"
    progress(0.05, "Carregando o modelo de IA" + (" (GPU)" if device != "cpu" else " (CPU, mais lento)"))
    model = TSR.from_pretrained("stabilityai/TripoSR", config_name="config.yaml", weight_name="model.ckpt")
    model.renderer.set_chunk_size(CHUNK_SIZE)
    model.to(device)

    progress(0.25, "Removendo o fundo da imagem")
    image = remove_background(Image.open(args.image).convert("RGBA"), rembg.new_session())
    image = resize_foreground(image, FOREGROUND_RATIO)
    pixels = np.array(image).astype(np.float32) / 255.0
    pixels = pixels[:, :, :3] * pixels[:, :, 3:4] + (1 - pixels[:, :, 3:4]) * 0.5
    image = Image.fromarray((pixels * 255.0).astype(np.uint8))

    progress(0.45, "Reconstruindo em 3D")
    with torch.no_grad():
        scene_codes = model([image], device=device)
    progress(0.7, "Extraindo a malha")
    mesh = model.extract_mesh(scene_codes, True, resolution=MARCHING_CUBES_RESOLUTION)[0]
    # TripoSR's frame is Z up, looking down -X: turn it to glTF's Y up, facing +Z
    mesh.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [1, 0, 0]))
    mesh.apply_transform(trimesh.transformations.rotation_matrix(-np.pi / 2, [0, 1, 0]))
    trimesh.repair.fix_normals(mesh)
    mesh.export(args.output)
    progress(0.8, f"Malha gerada: {len(mesh.faces)} triângulos")


if __name__ == "__main__":
    main()
