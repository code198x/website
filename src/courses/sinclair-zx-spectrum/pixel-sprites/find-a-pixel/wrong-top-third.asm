; expect: stars are not lit
; A sprite at any pixel, stage 3: find a pixel in memory.
; Wrong: the address ignores which third of the screen the row is in.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 call draw_stars
hold:
 jr hold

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

; Light the pixel at row D, column E.
plot:
 call pixel_address
 ld a,e
 and 7
 ld b,a
 ld a,$80
 jr z,plot_set
plot_shift:
 rrca
 djnz plot_shift
plot_set:
 or (hl)
 ld (hl),a
 ret

; Find the screen byte that holds a pixel. D is the row, 0 to 191, and E is
; the column, 0 to 255. HL comes back holding the address. BC and DE are kept.
pixel_address:
 ld a,d
 and 7
 or $40
 ld h,a
 ld a,d
 and $38
 rlca
 rlca
 ld l,a
 ld a,e
 rrca
 rrca
 rrca
 and 31
 or l
 ld l,a
 ret

; Clear the screen: black paper, white ink.
clear:
 xor a
 out ($FE),a
 ld hl,$4000
 ld de,$4001
 ld bc,6143
 ld (hl),a
 ldir
 ld hl,$5800
 ld de,$5801
 ld bc,767
 ld (hl),$47
 ldir
 ret

; Written by art.py. Each star is a column and a row.
STARS equ 56
stars:
 defb 165,62
 defb 202,190
 defb 24,42
 defb 48,117
 defb 29,153
 defb 109,33
 defb 44,135
 defb 214,41
 defb 123,47
 defb 217,39
 defb 63,81
 defb 31,171
 defb 203,36
 defb 113,35
 defb 68,98
 defb 214,60
 defb 60,170
 defb 157,167
 defb 92,50
 defb 96,119
 defb 49,164
 defb 32,168
 defb 30,182
 defb 105,151
 defb 218,104
 defb 238,173
 defb 232,116
 defb 153,87
 defb 92,86
 defb 41,171
 defb 153,158
 defb 253,111
 defb 229,97
 defb 37,54
 defb 214,66
 defb 175,62
 defb 250,131
 defb 20,43
 defb 160,111
 defb 179,176
 defb 254,172
 defb 233,41
 defb 47,93
 defb 242,40
 defb 31,103
 defb 228,96
 defb 197,112
 defb 11,142
 defb 181,67
 defb 59,150
 defb 30,79
 defb 147,57
 defb 126,125
 defb 200,151
 defb 41,66
 defb 229,126
 end start
