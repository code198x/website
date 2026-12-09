; A sprite at any pixel, stage 2: prepare eight positions.
; The wing in each of its eight positions, with every pixel shown as a
; whole character square so it can be seen. Copy 5 is hidden.
 org 32768
start:
 di
 ld sp,$FCF0
 call clear
 ld ix,copies
 ld hl,$5800+8*32+8  ; the colour of the square at line 8, column 8
 ld c,8              ; eight copies, one to a line
line:
 ld d,(ix+0)         ; this copy's first byte
 ld e,(ix+1)         ; and its second
 ld b,16             ; sixteen pixels across
square:
 sla e
 rl d                ; the leftmost pixel moves into the carry
 ld a,%00001000      ; a dark pixel: a blue square
 jr nc,paint
 ld a,%01111000      ; a lit pixel: a bright white square
paint:
 ld (hl),a
 inc hl
 djnz square
 ld de,16
 add hl,de           ; down to the start of the next line
 inc ix
 inc ix
 dec c
 jr nz,line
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
