; A sprite at any pixel, stage 3: find a row in memory.
; The line comes out broken. The third's bits are slid two places; they belong three places along.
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
pixel_address:
 ld a,d
 and 7               ; the row inside the character, 0 to 7
 or $40              ; the screen starts at $4000
 ld h,a              ; each row inside the character is 256 bytes on
 ld a,d
 and $C0             ; which third of the screen
 rrca
 rrca                ; slid two places right. It should be three.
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

 include "plot.inc"     ; plot, which lights one pixel: stage 4 explains it
 include "helpers.inc"  ; clear
 end start
