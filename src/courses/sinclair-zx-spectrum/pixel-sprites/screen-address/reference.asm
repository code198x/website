; A sprite at any pixel, stage 3: find a row in memory.
; One unbroken line from corner to corner: every row is where it belongs.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld d,0              ; the row
line:
 ld e,d              ; the column is the same number, so the line slopes
 call plot
 inc d
 ld a,d
 cp 192              ; one pixel for each of the screen's 192 rows
 jr nz,line
hold:
 jr hold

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

 include "plot.inc"     ; plot, which lights one pixel: stage 4 explains it
 include "helpers.inc"  ; clear
 end start
