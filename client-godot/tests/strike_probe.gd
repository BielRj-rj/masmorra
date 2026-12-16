extends Node3D

## Stand-in enemy that only counts the hits it takes.

var alive: bool = true
var hits: int = 0

func take_damage(_amount: int, _knockback: Vector3, _critical: bool) -> void:
	hits += 1
