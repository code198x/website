; expect: of the stars is gone
; A sprite at any pixel, stage 6: flip pixels to move.
; Wrong: the ship is removed by clearing its bytes, which takes the stars with it.
 org 32768
SHIP_ROW equ 160
start:
 ld sp,$FCF0
 call clear
 call draw_stars
 ld a,(ship_x)
 ld e,a
 ld d,SHIP_ROW
 call draw_ship
main:
 halt                ; wait for the next frame
 call wipe_ship
 call steer
 ld a,(ship_x)
 ld e,a
 ld d,SHIP_ROW
 call draw_ship      ; flip it on at its new place
 jr main

; O moves the ship left and P moves it right, two pixels at a time.
steer:
 ld bc,$DFFE
 in a,(c)
 and 3
 cp 1
 jr z,steer_left
 cp 2
 ret nz
 ld a,(ship_x)
 add a,2
 cp 225
 jr c,steer_store
 ld a,224
 jr steer_store
steer_left:
 ld a,(ship_x)
 sub 2
 cp 8
 jr nc,steer_store
 ld a,8
steer_store:
 ld (ship_x),a
 ret

; Remove the ship by clearing the bytes it sits in.
wipe_ship:
 ld a,(ship_x)
 ld e,a
 ld d,SHIP_ROW
 call pixel_address
 ld b,16
wipe_row:
 push hl
 xor a
 ld (hl),a
 inc hl
 ld (hl),a
 inc hl
 ld (hl),a
 inc hl
 ld (hl),a
 pop hl
 call next_row
 djnz wipe_row
 ret

; Draw the ship with its top-left corner at row D, column E.
draw_ship:
 push de
 ld a,e
 and 7
 ld l,a
 ld h,0
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 add hl,hl
 ld de,ship_sprites
 add hl,de
 ld (copy),hl
 pop de
 call pixel_address
 ld de,(copy)
 ld b,16
draw_ship_row:
 push hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 ld a,(de)
 xor (hl)
 ld (hl),a
 inc de
 inc hl
 pop hl
 call next_row
 djnz draw_ship_row
 ret
copy: defw 0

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
 and $C0
 rrca
 rrca
 rrca
 or h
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

ship_x: defb 116
; Written by art.py. The ship: eight shifted copies, each sixteen rows of four bytes.
ship_sprites:
; moved right 0
 defb $00,$18,$00,$00
 defb $00,$18,$00,$00
 defb $00,$3C,$00,$00
 defb $00,$24,$00,$00
 defb $00,$66,$00,$00
 defb $00,$7E,$00,$00
 defb $00,$FF,$00,$00
 defb $01,$FF,$80,$00
 defb $03,$DB,$C0,$00
 defb $07,$DB,$E0,$00
 defb $0F,$DB,$F0,$00
 defb $0E,$7E,$70,$00
 defb $0C,$3C,$30,$00
 defb $08,$18,$10,$00
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 1
 defb $00,$0C,$00,$00
 defb $00,$0C,$00,$00
 defb $00,$1E,$00,$00
 defb $00,$12,$00,$00
 defb $00,$33,$00,$00
 defb $00,$3F,$00,$00
 defb $00,$7F,$80,$00
 defb $00,$FF,$C0,$00
 defb $01,$ED,$E0,$00
 defb $03,$ED,$F0,$00
 defb $07,$ED,$F8,$00
 defb $07,$3F,$38,$00
 defb $06,$1E,$18,$00
 defb $04,$0C,$08,$00
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 2
 defb $00,$06,$00,$00
 defb $00,$06,$00,$00
 defb $00,$0F,$00,$00
 defb $00,$09,$00,$00
 defb $00,$19,$80,$00
 defb $00,$1F,$80,$00
 defb $00,$3F,$C0,$00
 defb $00,$7F,$E0,$00
 defb $00,$F6,$F0,$00
 defb $01,$F6,$F8,$00
 defb $03,$F6,$FC,$00
 defb $03,$9F,$9C,$00
 defb $03,$0F,$0C,$00
 defb $02,$06,$04,$00
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 3
 defb $00,$03,$00,$00
 defb $00,$03,$00,$00
 defb $00,$07,$80,$00
 defb $00,$04,$80,$00
 defb $00,$0C,$C0,$00
 defb $00,$0F,$C0,$00
 defb $00,$1F,$E0,$00
 defb $00,$3F,$F0,$00
 defb $00,$7B,$78,$00
 defb $00,$FB,$7C,$00
 defb $01,$FB,$7E,$00
 defb $01,$CF,$CE,$00
 defb $01,$87,$86,$00
 defb $01,$03,$02,$00
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 4
 defb $00,$01,$80,$00
 defb $00,$01,$80,$00
 defb $00,$03,$C0,$00
 defb $00,$02,$40,$00
 defb $00,$06,$60,$00
 defb $00,$07,$E0,$00
 defb $00,$0F,$F0,$00
 defb $00,$1F,$F8,$00
 defb $00,$3D,$BC,$00
 defb $00,$7D,$BE,$00
 defb $00,$FD,$BF,$00
 defb $00,$E7,$E7,$00
 defb $00,$C3,$C3,$00
 defb $00,$81,$81,$00
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 5
 defb $00,$00,$C0,$00
 defb $00,$00,$C0,$00
 defb $00,$01,$E0,$00
 defb $00,$01,$20,$00
 defb $00,$03,$30,$00
 defb $00,$03,$F0,$00
 defb $00,$07,$F8,$00
 defb $00,$0F,$FC,$00
 defb $00,$1E,$DE,$00
 defb $00,$3E,$DF,$00
 defb $00,$7E,$DF,$80
 defb $00,$73,$F3,$80
 defb $00,$61,$E1,$80
 defb $00,$40,$C0,$80
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 6
 defb $00,$00,$60,$00
 defb $00,$00,$60,$00
 defb $00,$00,$F0,$00
 defb $00,$00,$90,$00
 defb $00,$01,$98,$00
 defb $00,$01,$F8,$00
 defb $00,$03,$FC,$00
 defb $00,$07,$FE,$00
 defb $00,$0F,$6F,$00
 defb $00,$1F,$6F,$80
 defb $00,$3F,$6F,$C0
 defb $00,$39,$F9,$C0
 defb $00,$30,$F0,$C0
 defb $00,$20,$60,$40
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
; moved right 7
 defb $00,$00,$30,$00
 defb $00,$00,$30,$00
 defb $00,$00,$78,$00
 defb $00,$00,$48,$00
 defb $00,$00,$CC,$00
 defb $00,$00,$FC,$00
 defb $00,$01,$FE,$00
 defb $00,$03,$FF,$00
 defb $00,$07,$B7,$80
 defb $00,$0F,$B7,$C0
 defb $00,$1F,$B7,$E0
 defb $00,$1C,$FC,$E0
 defb $00,$18,$78,$60
 defb $00,$10,$30,$20
 defb $00,$00,$00,$00
 defb $00,$00,$00,$00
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
