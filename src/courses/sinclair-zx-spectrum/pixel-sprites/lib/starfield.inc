; Finished in stage 4: light every star in the table.

; Light every star in the table.
draw_stars:
 ld ix,stars
 ld c,STARS
draw_stars_next:
 ld e,(ix+0)
 ld d,(ix+1)
 call plot
 inc ix
 inc ix
 dec c
 jr nz,draw_stars_next
 ret
