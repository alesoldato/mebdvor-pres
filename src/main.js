import { createSlide } from './slides'
import { startPresentation } from './core/slide-controller'

const slides = Array.from(document.querySelectorAll('.slide'), createSlide)
startPresentation(slides)
