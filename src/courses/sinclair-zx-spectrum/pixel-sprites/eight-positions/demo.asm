; A sprite at any pixel, stage 2: prepare eight positions.
; The wing in each of its eight positions. Copy 5 is hidden.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld hl,copies
 ld de,$4800         ; row 64, column 0
 ld b,8
show:
 ld a,(hl)
 ld (de),a           ; the first byte of this copy
 inc hl
 inc e
 ld a,(hl)
 ld (de),a           ; and the second
 inc hl
 dec e
 inc d               ; the next row of pixels is 256 bytes on
 djnz show
hold:
 jr hold

; The wing, moved right by 0 to 7 pixels. Each copy is two bytes.
copies:
 defb %11111101,%00000000     ; copy 0
 defb %01111110,%10000000     ; copy 1
 defb %00111111,%01000000     ; copy 2
 defb %00011111,%10100000     ; copy 3
 defb %00001111,%11010000     ; copy 4
 defb %00000000,%00000000     ; copy 5 is hidden: the question asks for it
 defb %00000011,%11110100     ; copy 6
 defb %00000001,%11111010     ; copy 7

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
 end start
