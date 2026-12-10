; expect: 256 bytes below
; Meet Assembly, practice: a row of five.
; Draw a character of your own in five cells side by side, from the top-left.
 org 32768
start:
 ld hl,character
 ld de,$4000
 call draw
 ld hl,character
 ld de,$4001
 call draw
 ld hl,character
 ld de,$4002
 call draw
 ld hl,character
 ld de,$4003
 call draw
 ld hl,character
 ld de,$4004
 call draw
hold:
 jr hold
draw:
 ld b,8
row:
 ld a,(hl)
 ld (de),a
 inc hl
 inc de
 djnz row
 ret
character:
 defb %00111100
 defb %01000010
 defb %10100101
 defb %10000001
 defb %10100101
 defb %10011001
 defb %01000010
 defb %00111100
 end start
