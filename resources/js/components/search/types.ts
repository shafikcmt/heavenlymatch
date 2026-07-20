export interface PaletteItem {
  registration_id: string
  name: string
  gender: 'male' | 'female'
  age: number | null
  district: string | null
  division: string | null
  highest_qualification: string | null
  occupation: string | null
  is_verified: boolean
  has_photo: boolean
  photo_url: string | null
  blurred: boolean
  match_score: number
}

export interface PaletteGroup {
  key: string
  items: PaletteItem[]
}

/** cmd+K filter chips. Booleans resolved server-side against the seeker's biodata. */
export type ChipKey = 'age' | 'religion' | 'education' | 'location' | 'marital'
