# Data Model

## Raw Import Layer

### RawTable
One per loaded CSV. Stored before any schema transformation.

```ts
interface RawTable {
  id: string
  label: string           // user-facing: "assay", "lithology", etc.
  filePath: string
  tableType: 'collar' | 'survey' | 'interval' | 'unknown'
  rows: Record<string, string>[]   // raw string values
  headers: string[]
  mapping: ColumnMapping           // standard field → actual column name
  validationResult: ValidationResult | null
}
```

### ColumnMapping
Maps standardised field names to the actual CSV column names.

```ts
type ColumnMapping = {
  hole_id?: string      // "Hole_ID", "HOLEID", "hole", etc.
  from?: string         // "Depth_From", "From", "startdepth", etc.
  to?: string           // "Depth_To", "To", "enddepth", etc.
  depth?: string        // survey depth
  x?: string            // Easting
  y?: string            // Northing
  z?: string            // RL / elevation
  dip?: string
  azimuth?: string
  [field: string]: string | undefined
}
```

## Domain Layer

### CollarRow
```ts
interface CollarRow {
  hole_id: string
  x: number   // Easting
  y: number   // Northing
  z: number   // RL
  total_depth?: number
  [field: string]: unknown   // any extra collar fields
}
```

### SurveyRow
```ts
interface SurveyRow {
  hole_id: string
  depth: number      // measured depth
  dip: number        // negative = downward (standard mining convention)
  azimuth: number    // degrees from north, 0–360
}
```

### IntervalRow
All interval-style tables (assay, lithology, alteration, chips) normalise to:
```ts
interface IntervalRow {
  hole_id: string
  from: number
  to: number
  [field: string]: unknown   // Au_ppm, Rock_Type, hex_colour, etc.
}
```

### IntervalTable
```ts
interface IntervalTable {
  id: string
  label: string
  sourceId: string          // → RawTable.id
  rows: IntervalRow[]
  numericFields: string[]   // inferred from first N rows
  categoricalFields: string[]
}
```

## Geometry Layer

### DrillTrace
Produced by the desurvey module. Stored as flat typed arrays for
efficient upload to Three.js BufferGeometry.

```ts
interface DrillTrace {
  hole_id: string
  vertices: Float32Array   // [x0,y0,z0, x1,y1,z1, ...]
  depths: Float32Array     // measured depth at each vertex
}
```

## Column Alias Reference

### Hole ID
`hole_id`, `holeid`, `hole`, `bhid`, `drillhole`, `name`

### From / depth
`from`, `depth_from`, `startdepth`, `fromdepth`, `depth_top`

### To
`to`, `depth_to`, `enddepth`, `todepth`, `depth_bot`, `depth_bottom`

### Survey depth
`depth`, `md`, `survey_depth`, `at`

### Dip
`dip`, `inclination`, `incl`, `dip_angle`

### Azimuth
`azimuth`, `azi`, `az`, `bearing`, `azim`

### Easting
`x`, `easting`, `east`, `utm_e`, `mge`

### Northing
`y`, `northing`, `north`, `utm_n`, `mgn`

### Elevation
`z`, `rl`, `elevation`, `elev`, `z_collar`, `collar_rl`
