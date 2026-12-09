; Finished in stage 3: find a pixel's byte, and move down a row.

; Find the screen byte that holds a pixel. D is the row, 0 to 191, and E is
; the column, 0 to 255. HL comes back holding the address. BC and DE are kept.
pixel_address:
 ld a,d
 and 7               ; the row inside the character, 0 to 7
 or $40              ; the screen starts at $4000
 ld h,a              ; each row inside the character is 256 bytes on
 ld a,d
 and $C0             ; which third of the screen
 rrca
 rrca
 rrca                ; slid three places right: each third is 2048 bytes on
 or h
 ld h,a
 ld a,d
 and $38             ; which line of characters in the third
 rlca
 rlca                ; slid two places left: each line is 32 bytes on
 ld l,a
 ld a,e
 rrca
 rrca
 rrca
 and 31              ; the column divided by 8: which byte along the row
 or l
 ld l,a
 ret

; Move HL down one row of pixels.
next_row:
 inc h
 ld a,h
 and 7
 ret nz
 ld a,l
 add a,32
 ld l,a
 ret c
 ld a,h
 sub 8
 ld h,a
 ret
