; Shows a 16×16 masked sprite over a striped backdrop.
;
; The sprite's bytes are added after this program, as build198x image sprite
; writes them: bitmap (32 bytes, ink is 1), mask (32 bytes, cover is 0) and
; attributes (4 bytes, one a cell, not used here), each labelled, then END.

 org 32768
start:
; The backdrop: every other pixel row set, white ink on black paper.
 ld h,$40
stripes:
 ld l,0
 ld a,h
 and 1               ; bit 0 of the high byte is bit 0 of the pixel row
 ld a,$ff
 jr z,fill
 xor a
fill:
 ld (hl),a
 inc l
 jr nz,fill
 inc h
 ld a,h
 cp $58
 jr nz,stripes
 ld hl,$5800
 ld de,$5801
 ld bc,767
 ld (hl),%00000111
 ldir

; The sprite, at character column 15, row 11: each screen byte becomes
; (screen AND mask) OR bitmap, so the mask clears what the sprite covers
; and the bitmap draws the ink on top.
 ld b,16             ; rows
 ld c,88             ; the first pixel row, 11 × 8
 ld de,bitmap
 ld ix,mask
row:
 push bc
 ld a,c              ; the screen address of row C, byte 15
 and %00000111
 or $40
 ld h,a
 ld a,c
 and %11000000
 rrca
 rrca
 rrca
 or h
 ld h,a
 ld a,c
 and %00111000
 rlca
 rlca
 or 15
 ld l,a
 ld b,2              ; two bytes across
byte:
 ld a,(hl)
 and (ix+0)
 ld c,a
 ld a,(de)
 or c
 ld (hl),a
 inc hl
 inc de
 inc ix
 djnz byte
 pop bc
 inc c
 djnz row

; The colours are left alone: the sprite takes the backdrop's white ink, so
; no cell changes colour around it.

hold:
 jr hold
