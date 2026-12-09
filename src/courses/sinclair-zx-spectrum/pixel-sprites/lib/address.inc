; Finished in stage 3: find a pixel's byte, and move down a row.

; Find the screen byte that holds a pixel. D is the row, 0 to 191, and E is
; the column, 0 to 255. HL comes back holding the address. BC and DE are kept.
; The address is made of five parts:
;   H = 0 1 0 T T R R R     L = C C C X X X X X
;   T: which third of the screen     (the row's bits 7 and 6)
;   R: which row of the character    (the row's bits 2 to 0)
;   C: which line of the third       (the row's bits 5 to 3)
;   X: which byte along the row      (the column divided by 8)
pixel_address:
 ld a,d
 and 7               ; R: the row inside the character
 or $40              ; the screen starts at $4000
 ld h,a
 ld a,d
 and $C0             ; the row's top two bits: which third of the screen
 rrca
 rrca
 rrca                ; three places right, to bits 4 and 3
 or h
 ld h,a
 ld a,d
 and $38             ; C: the line inside the third
 rlca
 rlca                ; two places left, to bits 7 to 5
 ld l,a
 ld a,e
 rrca
 rrca
 rrca
 and 31              ; X: the column divided by 8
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
