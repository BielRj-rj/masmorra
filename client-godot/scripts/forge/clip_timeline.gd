class_name ClipTimeline
extends RefCounted

## Joins pieces of animation clips into one action and tells which pose each sprite frame shows.
## Segment: [clip, start, end, frame count]. Fewer frames over the same span = faster motion.

var segments: Array
var loops: bool
var frame_count: int = 0

func _init(config: Dictionary) -> void:
	segments = config["segments"]
	loops = bool(config.get("loop", false))
	for segment: Array in segments:
		frame_count += int(segment[3])

## `frame` may be fractional, to sample the motion between two sprite frames.
func sample(frame: float) -> Dictionary:
	var local := fposmod(frame, frame_count) if loops else clampf(frame, 0.0, frame_count - 1.0)
	for i in segments.size():
		var count := float(segments[i][3])
		if local < count or i == segments.size() - 1:
			return {"clip": segments[i][0], "time": lerpf(float(segments[i][1]), float(segments[i][2]), local / count)}
		local -= count
	return {}
