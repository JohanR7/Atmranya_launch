// Import GSAP from here, not from 'gsap', so plugins are always registered.
import gsap from 'gsap'
import { DrawSVGPlugin } from 'gsap/DrawSVGPlugin'
import { ScrollTrigger } from 'gsap/ScrollTrigger'

gsap.registerPlugin(ScrollTrigger, DrawSVGPlugin)

export { gsap, ScrollTrigger }
