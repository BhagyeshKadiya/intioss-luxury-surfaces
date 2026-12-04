# INTIOSS Semantic Label Mapping

## Normalized Taxonomy (26 Classes)
- **Architectural Targets**: `floor`, `wall`, `exterior_wall`, `ceiling`, `countertop`, `tabletop`, `vanity`, `staircase`
- **Protected / Occlusion Classes**: `sky`, `window`, `door`, `glass`, `rug`, `sofa`, `chair`, `table`, `cabinet`, `bed`, `person`, `plant`, `tree`, `railing`, `water`, `appliance`, `fixture`
- **Fallback**: `unknown` (never promoted to a valid target surface)

## Application Filtering
| Application | Allowed Targets | Protected Classes |
| :--- | :--- | :--- |
| `flooring` | `floor` | `rug`, `sofa`, `chair`, `table`, `tabletop`, `cabinet`, `bed`, `plant`, `tree`, `person`, `fixture`, `appliance`, `wall`, `exterior_wall`, `ceiling`, `window`, `door`, `glass`, `sky`, `railing`, `water` |
| `wall-cladding-interior` | `wall` | `floor`, `ceiling`, `window`, `door`, `glass`, `sofa`, `chair`, `table`, `cabinet`, `bed`, `plant`, `person`, `fixture`, `appliance`, `sky` |
| `exterior-flooring` | `floor` | `sky`, `tree`, `plant`, `water`, `railing`, `sofa`, `chair`, `table`, `fixture`, `wall`, `exterior_wall`, `window`, `glass`, `person` |
