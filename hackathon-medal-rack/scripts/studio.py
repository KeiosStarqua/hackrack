"""Optional studio lighting for the unmodified SolidCraft 3MF triangles.
Run with uv run --no-project --python 3.12 --with mitsuba --with pillow --with numpy scripts/studio.py
"""
import sys
from pathlib import Path
from zipfile import ZipFile
import xml.etree.ElementTree as ET
import mitsuba as mi
import numpy as np
from PIL import Image

mi.set_variant("scalar_rgb")
root=Path(__file__).resolve().parents[1]
file=Path(sys.argv[1]) if len(sys.argv)>1 else root/"output/3mf/hackathon-medal-rack.3mf"
size=int(sys.argv[2]) if len(sys.argv)>2 else 1440
spp=int(sys.argv[3]) if len(sys.argv)>3 else 144
out=Path(sys.argv[4]) if len(sys.argv)>4 else root/"output/previews/studio.png"
T=mi.ScalarTransform4f
def rgb(c):
    return {"type":"rgb","value":c}

def light(pos,sx,sy,power):
    return {"type":"rectangle","to_world":T.look_at(origin=pos,target=[0,0,8],up=[0,1,0])@T.scale([sx,sy,1]),
            "emitter":{"type":"area","radiance":rgb(power)}}

scene={"type":"scene","integrator":{"type":"path","max_depth":4},
       "sensor":{"type":"perspective","fov":28,
                 "to_world":T.look_at(origin=[196,125,700],target=[0,0,9],up=[0,1,0]),
                 "film":{"type":"hdrfilm","width":size,"height":size,"filter":{"type":"gaussian"}}},
       "wall":{"type":"rectangle","to_world":T.translate([0,0,-0.05])@T.scale(1600),
               "bsdf":{"type":"diffuse","reflectance":rgb([.48,.51,.54])}},
       "key": light([-290,390,380],225,108,[11,11,11]),
       "rim": light([360,70,175],48,260,[3.2,3.6,4.4]),
       "fill": light([-175,-310,260],205,75,[1.5,1.6,1.8]),
       "env":{"type":"constant","radiance":rgb([.42,.43,.46])}}
with ZipFile(file) as z:
    model=ET.fromstring(z.read("3D/3dmodel.model"))
for obj in model.findall(".//{*}object"):
    name=obj.attrib["name"]
    blue=name in ("Decor","HeaderText")
    mat={"type":"principled","metallic":0.52 if blue else 0.24,"roughness":0.31 if blue else 0.44,
         "base_color":rgb([.012,.25,.72] if blue else
                                  [.051,.059,.072] if name=="DisplayPanel" else [.036,.042,.052])}
    verts=np.array([[float(v.attrib[k]) for k in "xyz"] for v in obj.findall(".//{*}vertex")],dtype=np.float32)
    tris=np.array([[int(t.attrib[k]) for k in ("v1","v2","v3")] for t in obj.findall(".//{*}triangle")],dtype=np.uint32)
    props=mi.Properties()
    props["bsdf"]=mi.load_dict(mat)
    mesh=mi.Mesh(name,len(verts),len(tris),props)
    params=mi.traverse(mesh)
    params["vertex_positions"]=verts.flatten()
    params["faces"]=tris.flatten()
    params.update()
    scene[name]=mesh
render=np.array(mi.render(mi.load_dict(scene),spp=spp))
Image.fromarray((np.clip(render,0,1)**(1/2.2)*255).astype(np.uint8)).save(out)
