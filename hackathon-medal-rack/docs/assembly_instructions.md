# Assembly on a 256 mm bed

1. Start with `output/stl/hook-test-coupon.stl`. It contains the same J section
   and gusset as the rack, a Ø3.5 mm test bore and a separate Ø3 × 10 mm pin.
2. Load each `output/3mf/Quadrant_*.3mf` as a single multipart object.
   Assign graphite to Frame and blue to Decor. Keep their relative XYZ positions.
   TL and TR form the top, BL and BR the bottom as viewed from the front.
   Lay the rear of the frame on the bed and inspect supports under the hooks.
3. Print DisplayPanel, HeaderText and the seven JointPin files separately
   from `output/stl/parts/`. Keep the nine letters registered when transferring
   them to the frame. The standalone Decor STLs are for multipart import.
4. Dry-fit the pins in the Ø3.5 mm sockets. Two pass through the header seam,
   three through the rail seams and two through the side columns. Check the
   rear faces for a flush fit. Pins locate the parts. The structural seams
   require a tested bonding or fastening method before loading.
5. Centre the letters 11 mm below the top edge, spanning 240 mm. Secure them
   to the header. Seat the panel with removable retention in the 0.25 mm
   backing gap. The pocket has no snap lock.
6. Check screw spacing of 284 mm and test the head in the Ø11 × 3.6 mm
   seat. The model assumes a shank up to 5 mm and a head up to Ø10 × 3 mm.
   Test the mounting method and assembled rack before hanging medals.
