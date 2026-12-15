"""Packs Medieval Village MegaKit (Quaternius, CC0) glTF pieces into jogo/lpc/v2/kit.json.

Each piece becomes a self-contained GLB (base colour only, textures downscaled to 512px JPEG)
stored as base64, because the artifact/static hosting only serves .json and images.
Usage: python3 build_kit.py "<path to Medieval Village MegaKit[Standard]/glTF>" <out kit.json>
"""
import base64, io, json, struct, sys
from PIL import Image

PIECES = """Wall_Plaster_Straight Wall_Plaster_Door_Round Wall_Plaster_Window_Wide_Round
Wall_UnevenBrick_Straight Wall_UnevenBrick_Window_Wide_Round Wall_UnevenBrick_Door_Round
Corner_Exterior_Wood Corner_Exterior_Brick Prop_Chimney Prop_Chimney2 Prop_Vine2 Prop_Vine5
Roof_RoundTiles_4x4 Roof_RoundTiles_4x6 Roof_RoundTiles_4x8 Roof_RoundTiles_6x4 Roof_RoundTiles_6x6
Roof_RoundTiles_6x8 Roof_RoundTiles_8x8 Roof_RoundTiles_8x12 Roof_Tower_RoundTiles
Roof_Front_Brick4 Roof_Front_Brick6 Roof_Front_Brick8 Door_1_Round Balcony_Simple_Straight
Prop_Support Stairs_Exterior_Platform""".split()


def pack(src: str, name: str, cache: dict) -> bytes:
    j = json.load(open(f"{src}/{name}.gltf"))
    blob = bytearray(open(f"{src}/{j['buffers'][0]['uri']}", 'rb').read())
    used = set()
    for m in j.get('materials', []):
        pbr = m.setdefault('pbrMetallicRoughness', {})
        for k in ('normalTexture', 'occlusionTexture', 'emissiveTexture'):
            m.pop(k, None)
        pbr.pop('metallicRoughnessTexture', None)
        pbr['metallicFactor'] = 0
        pbr['roughnessFactor'] = 1
        if 'baseColorTexture' in pbr:
            used.add(j['textures'][pbr['baseColorTexture']['index']]['source'])
    for i, img in enumerate(j.get('images', [])):
        data = b''
        if i in used:
            uri = img['uri']
            if uri not in cache:
                im = Image.open(f"{src}/{uri}").convert('RGB')
                im.thumbnail((512, 512))
                out = io.BytesIO()
                im.save(out, 'JPEG', quality=82)
                cache[uri] = out.getvalue()
            data = cache[uri]
        while len(blob) % 4:
            blob.append(0)
        j['bufferViews'].append({'buffer': 0, 'byteOffset': len(blob), 'byteLength': len(data)})
        blob += data
        img.pop('uri', None)
        img['bufferView'] = len(j['bufferViews']) - 1
        img['mimeType'] = 'image/jpeg'
    while len(blob) % 4:
        blob.append(0)
    j['buffers'] = [{'byteLength': len(blob)}]
    js = json.dumps(j).encode()
    while len(js) % 4:
        js += b' '
    return (struct.pack('<III', 0x46546C67, 2, 28 + len(js) + len(blob))
            + struct.pack('<II', len(js), 0x4E4F534A) + js
            + struct.pack('<II', len(blob), 0x004E4942) + bytes(blob))


if __name__ == '__main__':
    src, out = sys.argv[1], sys.argv[2]
    cache: dict = {}
    kit = {n: base64.b64encode(pack(src, n, cache)).decode() for n in PIECES}
    json.dump(kit, open(out, 'w'))
    print(len(kit), 'pieces')
