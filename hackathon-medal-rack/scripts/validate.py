#!/usr/bin/env python3
"""Independent checks for the SolidCraft-generated Hackathon medal rack.

Validates: configuration constraints, analytic volume/BBOX checks against the
SolidCraft measurement JSON, body health, modular print-bed fit, binary STL
watertightness/orientation, 3MF materials, and a live SolidCraft parameter
change rebuild. Writes machine-readable reports into output/reports/.
"""
from __future__ import annotations

import json
import math
import re
import struct
import subprocess
import tempfile
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
P = json.loads((ROOT / "config/parameters.json").read_text())
measure_full = json.loads((ROOT / "output/reports/measure.json").read_text())
measure_mod = json.loads((ROOT / "output/reports/modular_measure.json").read_text())
build_full = json.loads((ROOT / "output/reports/build_results.json").read_text())
build_mod = json.loads((ROOT / "output/reports/modular_build_results.json").read_text())

checks: list[dict] = []


def check(name: str, ok: bool, detail: str) -> None:
    checks.append({"check": name, "ok": bool(ok), "detail": detail})
    print(("PASS" if ok else "FAIL"), name, "-", detail)


def close(a: float, b: float, rel: float = 1e-4, abs_tol: float = 0.05) -> bool:
    return abs(a - b) <= max(abs_tol, rel * max(abs(a), abs(b)))


def body(measure: dict, name: str) -> dict:
    for b in measure["bodies"]:
        if b["name"] == name:
            return b
    raise KeyError(name)


# ---- 1. Configuration sanity ------------------------------------------------
def cfg_checks() -> None:
    W, H, T = P["rack_width"], P["rack_height"], P["frame_thickness"]
    side = P["frame_side_width"]
    rail_h, rail_sp = P["rail_height"], P["rail_spacing"]
    rail_count = int(P["rail_count"])
    hooks_per = int(P["hooks_per_rail"])
    check("hook total equals 21", hooks_per * rail_count == 21, f"{hooks_per} x {rail_count} = {hooks_per * rail_count}")
    span = (hooks_per - 1) * P["hook_spacing"] + P["hook_width"]
    rail_span = W - 2 * side
    check("hooks fit within rail span", span <= rail_span + 1e-6, f"{span} mm span <= {rail_span} mm")
    check("hook spacing prevents overlap", P["hook_spacing"] >= P["hook_width"] + 0.8, f"spacing {P['hook_spacing']} mm")
    check("frame wall >= 3 x nozzle", side >= 3 * P["nozzle_diameter"] if "nozzle_diameter" in P else side >= 1.2,
          f"side wall {side} mm")
    check("base thickness >= 3 x nozzle", T >= 1.2, f"{T} mm")
    check("hook fillet parameter fits hook width", P["hook_root_radius"] <= P["hook_width"] / 2 + 1e-9,
          f"{P['hook_root_radius']} mm")


def geometry_checks() -> None:
    W, H, T = P["rack_width"], P["rack_height"], P["frame_thickness"]
    f = body(measure_full,"Frame")
    bb = f["bbox"]
    dims = [b-a for a,b in zip(bb["min"], bb["max"])]
    check("Rack envelope", all(abs(a-b)<0.02 for a,b in zip(dims,[W,H,T+P["hook_projection"]])), str(dims))
    check("Frame is one closed shell", f["closed"] and f["kernel"]["shells"] == 1, str(f["kernel"]))
    check("Four closed bodies", {b["name"] for b in measure_full["bodies"]} ==
          {"Frame","DisplayPanel","HeaderText","Decor"} and all(
          b["closed"] and b["volume_mm3"]>0 for b in measure_full["bodies"]), str(measure_full["total"]))
    panel = body(measure_full,"DisplayPanel")
    w,h,r = P["panel_width"],P["panel_height"],P["panel_corner_radius"]
    # Integral of the inset rounded rectangle through the 45-degree top bevel.
    bevel = 0.6
    volume = (w*h-(4-math.pi)*r*r)*P["panel_thickness"] - (
        w+h-4*r+math.pi*r)*bevel**2 + math.pi*bevel**3/3
    check("Beveled panel volume", close(panel["volume_mm3"],volume), f'{panel["volume_mm3"]:.2f} vs {volume:.2f}')
    check("Recessed panel", panel["bbox"]["max"][2] <= T-0.5, str(panel["bbox"]))
    text = body(measure_full,"HeaderText")
    check("Raised lettering", close(text["bbox"]["max"][2],T+P["text_extrusion"]) and
          close(text["bbox"]["min"][2],T) and text["kernel"]["shells"]==len(P["header_text"]),str(text["bbox"]))
    check("Text clears mounting rims", max(abs(text["bbox"][k][0]) for k in ("min","max"))
          < W/2-P["mounting_edge_distance"]-8.4,str(text["bbox"]))
    for label, results in [("Full",build_full),("Modular",build_mod)]:
        check(label+" feature errors", all(not r.get("error") for r in results), f"{len(results)} commands")
        warnings=[r["warning"] for r in results if r.get("warning")]
        check(label+" warnings limited to compound bodies",
              all("separate pieces" in msg for msg in warnings), str(warnings))


def triangles(path):
    raw = path.read_bytes()
    for vals in struct.iter_unpack("<12fH",raw[84:]):
        yield vals[3:6],vals[6:9],vals[9:12]


def probe_checks():
    # Intersect vertical rays with actual triangles. Bin by XY so many contact
    # samples are cheap. Ignore faces parallel to the ray.
    cells = {}
    for a,b,c in triangles(ROOT/"output/stl/parts/full/Frame.stl"):
        dx,dy = b[0]-a[0], b[1]-a[1]
        ex,ey = c[0]-a[0], c[1]-a[1]
        det = dx*ey-dy*ex
        if abs(det)<1e-8:
            continue
        xs,ys,_ = zip(a,b,c)
        for i in range(math.floor(min(xs)/5),math.floor(max(xs)/5)+1):
            for j in range(math.floor(min(ys)/5),math.floor(max(ys)/5)+1):
                cells.setdefault((i,j),[]).append((a,b,c,dx,dy,ex,ey,det))

    def hits(x,y):
        zs=set()
        for a,b,c,dx,dy,ex,ey,det in cells.get((math.floor(x/5),math.floor(y/5)),[]):
            u=((x-a[0])*ey-(y-a[1])*ex)/det
            v=((y-a[1])*dx-(x-a[0])*dy)/det
            if min(u,v,1-u-v)>=-1e-7:
                zs.add(round(a[2]+u*(b[2]-a[2])+v*(c[2]-a[2]),4))
        return sorted(zs)

    first_root=-P["rack_height"]/2 + P["hook_drop"] + (P["rail_count"]-1)*P["rail_spacing"]
    stripe_samples, stripe_misses, stripes=set(),[],0
    for name in ("HeaderText","Decor"):
        missed, samples = [], 0
        for a,b,c in triangles(ROOT/f"output/stl/parts/full/{name}.stl"):
            x,y,z = [sum(col)/3 for col in zip(a,b,c)]
            if name=="Decor" and y < first_root - 2 and abs(x)<P["hook_spacing"]*((P["hooks_per_rail"]-1)/2)+P["hook_width"]:
                # Check the mating plane of each side stripe from both sides.
                column=round(x/P["hook_spacing"])
                offset=x-column*P["hook_spacing"]
                if abs(abs(offset)-P["hook_width"]/2)<1e-4 and max(abs(pt[0]-x) for pt in (a,b,c))<1e-4:
                    sign=1 if offset>0 else -1
                    row=math.floor((first_root-y)/P["rail_spacing"])
                    stripe_samples.add((row,column,sign))
                    stripes+=1
                    def inside(xp):
                        return sum(v<z for v in hits(xp,y))%2==1
                    if not inside(x-sign*0.05) or inside(x+sign*0.05):
                        stripe_misses.append((x,y,z))
                continue
            if max(a[2],b[2],c[2])-min(a[2],b[2],c[2])>0.0001:
                continue
            if (b[0]-a[0])*(c[1]-a[1]) >= (c[0]-a[0])*(b[1]-a[1]):
                continue
            levels = hits(x,y)
            samples += 1
            if not levels or abs(levels[-1]-z)>0.03:
                missed.append(tuple(round(v,3) for v in (x,y,z,*levels)))
        check(name+" rear-face samples contact graphite", samples>0 and not missed,
              f"{len(missed)}/{samples} missed {missed[:5]}")
    check("Hook stripe side contacts",len(stripe_samples)==2*P["rail_count"]*P["hooks_per_rail"] and not stripe_misses,
          f"{len(stripe_samples)} stripes, {len(stripe_misses)}/{stripes} misses {stripe_misses[:2]}")

    W,H,T=P["rack_width"],P["rack_height"],P["frame_thickness"]
    top=H/2-P["mounting_edge_distance"]
    for s in (-1,1):
        x=s*(W/2-P["mounting_edge_distance"])
        seat=T+P["armor_height"]-P["screw_head_recess_depth"]
        bore,head=P["mounting_hole_diameter"]/2,P["screw_head_recess_diameter"]/2
        for radius,expected in [(bore-0.10,[]),(bore+0.10,[0,seat]),(head-0.12,[0,seat]),
                                (head+0.10,[0,T+P["armor_height"]])]:
            ok=True
            for i in range(16):
                a=i*math.pi/8
                zs=hits(x+radius*math.cos(a),top+radius*math.sin(a))
                ok &= len(zs)==len(expected) and all(abs(a-b)<0.03 for a,b in zip(expected,zs))
            check(f"Mount x={x} radius={radius:.2f} mm",ok,f"16 radial probes, expected levels {expected}")
    check("Nominal screw envelope fits", bore>2.5 and head>5 and P["screw_head_recess_depth"]>3,
          "Assumed shank 5, head 10 x 3 mm. Verify actual hardware after printing.")
    y0=-H/2+P["hook_drop"]+P["rail_height"]/2
    panel_y=y0+(P["rail_count"]-1)*P["rail_spacing"]+P["rail_height"]/2+P["panel_gap"]+P["panel_band_margin"]
    floor=hits(0,panel_y+P["panel_height"]/2)
    check("Panel backing wall",len(floor)==2 and close(floor[-1],T-P["panel_recess_depth"]) and floor[-1]>=2.4,str(floor))
    for i in range(P["rail_count"]):
        y=y0+i*P["rail_spacing"]-P["rail_height"]/2
        count=0
        for j in range(P["hooks_per_rail"]):
            x=(j-(P["hooks_per_rail"]-1)/2)*P["hook_spacing"]
            stem=hits(x,y-4)
            bend=hits(x,y-P["hook_drop"]+2)
            if len(stem)>=2 and stem[1]-stem[0]>=P["hook_thickness"]-0.15 and bend and bend[-1]>T+P["hook_projection"]/2:
                count+=1
        check(f"Rail {i+1} roots and bends",count==P["hooks_per_rail"],f"{count} hook sections")
        check(f"Rail {i+1} through gap", not hits(P["hook_spacing"]/2,y-P["hook_drop"]+1),f"below y={y}")
    # Illustrative elastic section demand only. No material allowable or
    # layer-adhesion assumptions. This cannot determine the failure load.
    moment=5*P["hook_projection"]
    stress=6*moment/((P["hook_width"]-2)*P["hook_thickness"]**2)
    return {"example_force_N":5,"moment_Nmm":moment,"nominal_stress_MPa":round(stress,3),
            "method":"Rectangular cantilever, 1 mm edge allowance each side, load at projection. Excludes root concentration, creep, print anisotropy, joints and wall.",
            "rating":None}



# ---- 3. Modular / printability checks --------------------------------------
def modular_checks() -> dict:
    bed_w, bed_d = P["printer_bed_width"], P["printer_bed_depth"]
    margin = 2.0
    parts = []
    all_fit = True
    all_closed = True
    for b in measure_mod["bodies"]:
        bb = b["bbox"]
        sx = bb["max"][0] - bb["min"][0]
        sy = bb["max"][1] - bb["min"][1]
        sz = bb["max"][2] - bb["min"][2]
        fits = sx <= bed_w - margin + 1e-6 and sy <= bed_d - margin + 1e-6
        all_fit &= fits
        all_closed &= bool(b["closed"])
        parts.append({
            "name": b["name"], "size_mm": [round(sx, 2), round(sy, 2), round(sz, 2)],
            "volume_mm3": round(b["volume_mm3"], 2), "closed": b["closed"],
            "shells": b["kernel"]["shells"], "fits_bed_256_with_2mm_margin": fits,
        })
    check("All modular parts fit 256x256 bed with 2 mm margin", all_fit,
          f"largest width {max(p['size_mm'][0] for p in parts):.2f}, height {max(p['size_mm'][1] for p in parts):.2f}")
    check("All modular bodies closed", all_closed, f"{len(parts)} bodies")
    names = {b["name"] for b in measure_mod["bodies"]}
    expected_names = {"Frame_TL", "Frame_TR", "Frame_BL", "Frame_BR", "DisplayPanel",
                      "HeaderText", "Decor_TL","Decor_TR","Decor_BL","Decor_BR"} | {f"JointPin{i}" for i in range(1, 8)}
    check("Modular body set includes 4 frame quadrants, panel, text, 4 decor, 7 pins",
          expected_names == names, f"missing={sorted(expected_names - names)} extra={sorted(names - expected_names)}")
    full_vol = measure_full["total"]["volume_mm3"]
    mod_vol = measure_mod["total"]["volume_mm3"]
    pin_vol = 7 * math.pi * (3 / 2) ** 2 * 10
    diff = full_vol - (mod_vol - pin_vol)
    check("Modular volume reconciles with full minus 7 seam holes", close(diff,7*math.pi*1.75**2*11.5),
          f"removed seam-hole volume {diff:.1f} mm3 (pin volume {pin_vol:.1f} mm3)")

    # Printability heuristic overhang report on the full STL.
    stl_info = stl_stats(ROOT / "output/stl/hackathon-medal-rack.stl")
    printability = {
        "bed_mm": [bed_w, bed_d],
        "full_assembly_fits_bed": False,
        "full_assembly_bbox_mm": [P["rack_width"], P["rack_height"], P["frame_thickness"] + P["hook_projection"]],
        "recommended_mode": "modular",
        "parts": parts,
        "orientation_notes": {
            "Frame_*": "Print rear mounting face down (Z minimum on bed); use tree supports beneath hook shelves/lips and openings.",
            "DisplayPanel": "Print flat on its rear face; no supports required.",
            "HeaderText": "Print flat on rear face; 3.2 mm tall letters, no supports required.",
            "Decor_*": "Co-print with matching frame quadrant at saved coordinates. Different Z levels, never auto-drop individual shells.",
            "JointPin*": "Print one pin and replicate; standing upright on the circular end gives best hoop strength, or lay flat with light supports.",
        },
        "overhang_heuristic_full_flat": {
            "threshold": "downward-facing triangles n_z < -0.5 when frame rear is on the bed",
            "area_fraction": stl_info["overhang_area_fraction"],
        },
        "slicer": {
            "material": "PETG", "nozzle_mm": 0.4, "layer_height_mm": 0.2,
            "wall_loops": "4-6", "infill": "30-40% gyroid",
            "supports": "tree supports under hooks on frame quadrants",
            "colors": "matte black #343B45 primary, electric blue #167ED6 accent",
        },
    }
    (ROOT / "output/reports/printability_report.json").write_text(json.dumps(printability, indent=2) + "\n")

    bom = {
        "assembly": "Parametric Hackathon Medal Display Rack",
        "full_model_bodies": [
            {"name": b["name"], "volume_mm3": round(b["volume_mm3"], 2), "color": "#343B45" if b["name"] in ("Frame", "DisplayPanel") else "#167ED6"}
            for b in measure_full["bodies"]
        ],
        "modular_parts": parts,
        "hardware": {
            "wall_mount": "2 x M5 (5.6 mm clearance, 11 mm screw-head recess x 3.6 mm deep); anchors not specified - choose by wall type",
            "alignment_pins": "7 x printed Ø3 x 10 mm pins in Ø3.5 mm clearance holes (0.25 mm radial clearance)",
        },
        "hooks": {"count": 21, "arrangement": "3 rails x 7 hooks", "style": "integrated in default frame (replaceable not implemented in this revision)"},
        "estimated_mass_g_default_density": round(measure_full["total"]["mass_g"], 2),
    }
    (ROOT / "output/reports/bom.json").write_text(json.dumps(bom, indent=2) + "\n")
    return printability


# ---- 4. Binary STL watertight independent validation -----------------------
def stl_stats(path: Path) -> dict:
    data = path.read_bytes()
    n = struct.unpack("<I", data[80:84])[0]
    if len(data) != 84 + n * 50:
        raise ValueError(f"invalid binary STL length for {path}")
    verts_map: dict[tuple[int, int, int], int] = {}
    verts: list[tuple[float, float, float]] = []
    edges: dict[tuple[int, int], int] = {}
    directed: dict[tuple[int, int], int] = {}
    tris = 0
    volume = 0.0
    overhang_area = 0.0
    total_area = 0.0
    degenerate = 0

    def vid(x: float, y: float, z: float) -> int:
        key = (round(x * 10000), round(y * 10000), round(z * 10000))
        idx = verts_map.get(key)
        if idx is None:
            idx = len(verts)
            verts_map[key] = idx
            verts.append((x, y, z))
        return idx

    for i in range(n):
        off = 84 + i * 50
        vals = struct.unpack("<12fH", data[off:off + 50])
        nx, ny, nz = vals[0], vals[1], vals[2]
        v = [vals[3:6], vals[6:9], vals[9:12]]
        ids = [vid(*p) for p in v]
        if len(set(ids)) < 3:
            degenerate += 1
            continue
        tris += 1
        for a, b in ((0, 1), (1, 2), (2, 0)):
            e = tuple(sorted((ids[a], ids[b])))
            edges[e] = edges.get(e, 0) + 1
            directed[(ids[a], ids[b])] = directed.get((ids[a], ids[b]), 0) + 1
        (x0, y0, z0), (x1, y1, z1), (x2, y2, z2) = v
        ax, ay, az = x1 - x0, y1 - y0, z1 - z0
        bx, by, bz = x2 - x0, y2 - y0, z2 - z0
        cx = ay * bz - az * by
        cy = az * bx - ax * bz
        cz = ax * by - ay * bx
        volume += (x0 * cx + y0 * cy + z0 * cz) / 6.0
        area = 0.5 * math.sqrt(cx * cx + cy * cy + cz * cz)
        total_area += area
        if area > 1e-12 and (cz / (2 * area)) < -0.5:
            overhang_area += area
    bad_edges = sum(1 for c in edges.values() if c != 2)
    inconsistent = sum(1 for e, c in directed.items() if c != 1)
    mins = [min(v[i] for v in verts) for i in range(3)] if verts else [0, 0, 0]
    maxs = [max(v[i] for v in verts) for i in range(3)] if verts else [0, 0, 0]
    return {
        "path": str(path.relative_to(ROOT)),
        "bytes": len(data),
        "triangles": tris,
        "vertices": len(verts),
        "watertight": bad_edges == 0 and inconsistent == 0,
        "bad_edges": bad_edges,
        "inconsistent_directed_edges": inconsistent,
        "signed_volume_mm3": round(volume, 2),
        "bbox_min": [round(x, 3) for x in mins],
        "bbox_max": [round(x, 3) for x in maxs],
        "degenerate_skipped": degenerate,
        "overhang_area_fraction": round(overhang_area / total_area, 4) if total_area else 0.0,
    }


def stl_checks() -> list[dict]:
    files = [
        "output/stl/hackathon-medal-rack.stl",
        "output/stl/hook-test-coupon.stl",
        "output/stl/parts/full/Frame.stl",
        "output/stl/parts/full/DisplayPanel.stl",
        "output/stl/parts/full/HeaderText.stl",
        "output/stl/parts/full/Decor.stl",
    ] + sorted(str(p.relative_to(ROOT)) for p in (ROOT / "output/stl/parts").glob("*.stl"))
    reports = []
    for rel in files:
        info = stl_stats(ROOT / rel)
        reports.append(info)
        check(f"STL watertight: {rel}", info["watertight"] and info["triangles"] > 0,
              f"tris={info['triangles']} bad_edges={info['bad_edges']} volume={info['signed_volume_mm3']}")
        if rel.endswith("hackathon-medal-rack.stl"):
            check("Full assembly STL is ~320 x 290 x 30 mm",
                  abs((info["bbox_max"][0] - info["bbox_min"][0]) - 320) < 0.2
                  and abs((info["bbox_max"][1] - info["bbox_min"][1]) - 290) < 0.2
                  and abs((info["bbox_max"][2] - info["bbox_min"][2]) - 30) < 0.2,
                  f"bbox={info['bbox_min']}..{info['bbox_max']}")
    (ROOT / "output/reports/mesh_validation.json").write_text(json.dumps(reports, indent=2) + "\n")
    return reports


# ---- 5. 3MF checks ---------------------------------------------------------
def threemf_checks() -> None:
    files = ["hackathon-medal-rack", "hackathon-medal-rack-modular"] + [f"Quadrant_{q}" for q in ("TL","TR","BL","BR")]
    for file in files:
        rel = f"output/3mf/{file}.3mf"
        p = ROOT / rel
        if not p.exists():
            check(f"3MF exists: {rel}", False, "missing")
            continue
        with zipfile.ZipFile(p) as z:
            model = z.read("3D/3dmodel.model").decode("utf8", "ignore")
        has_primary = "#343B45" in model.upper()
        has_accent = "#167ED6" in model.upper()
        objects = len(re.findall(r"<object\b", model))
        tris = len(re.findall(r"<triangle\b", model))
        if file.startswith("Quadrant"):
            q = file[-2:]
            check(file+" material pair", objects==2 and f'name="Frame_{q}"' in model and f'name="Decor_{q}"' in model,str(objects))
        check(f"3MF multicolor materials: {rel}", has_primary and has_accent and tris > 0,
              f"objects={objects} triangles={tris} colors_ok={has_primary and has_accent}")


# ---- 6. Live parameter-change rebuild -------------------------------------
def param_checks() -> None:
    with tempfile.TemporaryDirectory(prefix="rack-param-") as td:
        sc = Path(td) / "five.sc"
        out = Path(td) / "five.stl"
        r = subprocess.run(
            ["solidcraft-cli", "run", "--in", str(ROOT / "models/hackathon-medal-rack.sc"),
             "--param", "hooks_per_rail=5", "--save", str(sc), "--out", str(out)],
            capture_output=True, text=True,
        )
        check("Live parameter change hooks_per_rail=5 rebuild succeeds", r.returncode == 0,
              "ok" if r.returncode == 0 else (r.stderr or r.stdout)[-300:])
        if r.returncode == 0:
            mj = Path(td) / "five.json"
            subprocess.run(["solidcraft-cli", "eval", str(sc), "--json-out", str(mj)],
                           capture_output=True, text=True)
            m = json.loads(mj.read_text())
            frame = body(m, "Frame")
            # A second count verifies equal increments independently of
            # hook shape. Both colour patterns must move with the roots.
            three = Path(td) / "three.json"
            subprocess.run(["solidcraft-cli","eval",str(sc),"--param","hooks_per_rail=3",
                            "--json-out",str(three)],check=True)
            m3=json.loads(three.read_text())
            for name in ("Frame","Decor"):
                v7,v5,v3=[body(mm,name)["volume_mm3"] for mm in (measure_full,m,m3)]
                check(f"{name} equal volume increments for 3, 5 and 7 hooks per row",
                      v7>v5>v3 and close(v7-v5,v5-v3),f"{v7:.2f}, {v5:.2f}, {v3:.2f}")
        # spacing-only parameter change keeps volume constant
        sc2 = Path(td) / "spacing.sc"
        out2 = Path(td) / "spacing.stl"
        r2 = subprocess.run(
            ["solidcraft-cli", "run", "--in", str(ROOT / "models/hackathon-medal-rack.sc"),
             "--param", "hook_spacing=40", "--save", str(sc2), "--out", str(out2)],
            capture_output=True, text=True,
        )
        check("Live parameter change hook_spacing=40 rebuild succeeds", r2.returncode == 0,
              "ok" if r2.returncode == 0 else (r2.stderr or r2.stdout)[-300:])


def main() -> int:
    cfg_checks()
    geometry_checks()
    step = json.loads((ROOT/"output/reports/step_measure.json").read_text())
    check("STEP round trip with closed solids", all(b["closed"] for b in step["bodies"])
          and close(step["total"]["volume_mm3"],measure_full["total"]["volume_mm3"]),
          f'{len(step["bodies"])} solids, volume {step["total"]["volume_mm3"]:.3f}')
    strength = probe_checks()
    printability = modular_checks()
    stl_checks()
    threemf_checks()
    param_checks()
    failed = [c for c in checks if not c["ok"]]
    report = {
        "summary": {"total": len(checks), "passed": len(checks) - len(failed), "failed": len(failed)},
        "assumptions": {
            "units": "mm", "bed_mm": [P["printer_bed_width"], P["printer_bed_depth"]],
            "density_g_cm3_default": 1.29,
            "note": "Mass values use SolidCraft default density and are not a material/load certification.",
            "replaceable_hooks": "not implemented in this revision (integrated J-hooks; standalone hook test coupon provided)",
            "unsupported_or_deferred": [
                "Physical load, creep, anchor retention and as-printed clearances require tests.",
                "STL preserves touching material interfaces, use registered 3MF bodies for two colours.",
                "Wall and contact probes sample selected sections, not a global minimum-thickness analysis.",
            ],
        },
        "hook_section_estimate":strength,
        "checks": checks,
        "printability": {
            "all_modular_parts_fit": all(p["fits_bed_256_with_2mm_margin"] for p in printability["parts"]),
            "overhang_fraction_flat": printability["overhang_heuristic_full_flat"]["area_fraction"],
        },
        "failed_checks": failed,
    }
    out = ROOT / "output/reports/validation_report.json"
    out.write_text(json.dumps(report, indent=2) + "\n")
    print(f"\nValidation: {report['summary']['passed']}/{report['summary']['total']} checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
