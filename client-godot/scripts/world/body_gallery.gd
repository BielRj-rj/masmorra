class_name BodyGallery
extends StudioBestiary

## Every playable body candidate (BodyWardrobe.BODY_VARIANTS, male and female) side by side in Mundo 0, so the art
## direction can be chosen by looking at them together. Walking up to one makes it strike.

func _init() -> void:
	per_row = 14 # one row along the back wall of the lab

func _shown_slugs() -> Array[String]:
	var slugs: Array[String] = []
	for gender: String in ["m", "f"]:
		for variant: String in BodyWardrobe.BODY_VARIANTS:
			var slug := PlayerBody.model_slug(gender, variant)
			if (variant == "" or slug.ends_with("_" + variant)) and not slugs.has(slug):
				slugs.append(slug)
	return slugs

## "KK Mago ♂": the body's label in the Corpo (B) row and its gender.
func _label(creature: StudioCreature) -> String:
	var female := creature.slug.begins_with("heroi_feminino")
	var variant := creature.slug.trim_prefix("heroi_feminino" if female else "heroi_masculino").trim_prefix("_")
	return "%s %s" % [BodyWardrobe.BODY_VARIANTS.get(variant, variant), "♀" if female else "♂"]

func _title(_has_models: bool) -> String:
	return "Galeria de corpos\n(escolha do estilo de arte)"
