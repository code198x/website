; Meet Assembly, stage 8: call a drawing routine.
; The character is drawn once. Draw a second, four cells to the right.
 org 32768
start:
 ld hl,character
 ld de,$4000         ; the top-left cell
 call draw           ; run the routine, then carry on here
after:
 ld hl,character     ; the routine moved HL on, so point it back
 ld de,$4004         ; four cells to the right
 call draw
hold:
 jr hold
; Draw a character. In: HL points at its eight bytes, DE at the top of a cell.
draw:
 ld b,8
row:
 ld a,(hl)
 ld (de),a
 inc hl
 inc d
 djnz row
 ret                 ; go back to whoever called
character:
 defb %00011000
 defb %00111100
 defb %01111110
 defb %11011011
 defb %11111111
 defb %00111100
 defb %01100110
 defb %01000010
 end start
