import pygame
import datetime
import sys
import math

# --- Configuration ---
# Work Hours
WORK_START_HOUR = 8
WORK_END_HOUR = 20  # 8 PM in 24-hour format
WORK_END_MINUTE = 30

# UI Design & Colors (Modern Dark Theme)
BACKGROUND_COLOR = (28, 28, 30)  # Dark Gray
FRAME_COLOR = (58, 58, 60)       # Slightly lighter gray for the hourglass frame
SAND_COLOR = (255, 149, 0)       # A vibrant orange for the sand
TEXT_COLOR = (244, 244, 245)     # Off-white
ACCENT_COLOR = (10, 132, 255)    # A bright blue for "Time Left"

# Screen & Hourglass Dimensions
SCREEN_WIDTH = 500
SCREEN_HEIGHT = 650
FPS = 60

# Hourglass geometry
HGLASS_CENTER_X = SCREEN_WIDTH // 2
HGLASS_TOP_Y = 100
HGLASS_BOTTOM_Y = 500
HGLASS_TOP_WIDTH = 180
HGLASS_NECK_WIDTH = 20
HGLASS_MAX_SAND_HEIGHT = (HGLASS_BOTTOM_Y - HGLASS_TOP_Y) // 2 - 10

# --- Initialize Pygame ---
pygame.init()
screen = pygame.display.set_mode((SCREEN_WIDTH, SCREEN_HEIGHT))
pygame.display.set_caption("Office Time Tracker - Sand Timer")
clock = pygame.time.Clock()

# --- Font Setup ---
# Try to use a nice system font, fall back to default if not found
try:
    font_large = pygame.font.SysFont("Segoe UI", 48, bold=True)
    font_medium = pygame.font.SysFont("Segoe UI", 24)
    font_small = pygame.font.SysFont("Segoe UI", 18)
except:
    font_large = pygame.font.Font(None, 48)
    font_medium = pygame.font.Font(None, 24)
    font_small = pygame.font.Font(None, 18)

# --- Time Calculation Function ---
def get_time_data():
    """Calculates the percentage of time gone and left for the workday."""
    now = datetime.datetime.now()
    
    work_start = now.replace(hour=WORK_START_HOUR, minute=0, second=0, microsecond=0)
    work_end = now.replace(hour=WORK_END_HOUR, minute=WORK_END_MINUTE, second=0, microsecond=0)
    total_duration = work_end - work_start

    if now < work_start:
        return 0, 100, "Workday has not started yet."
    if now > work_end:
        return 100, 0, "Workday is over! Go home."

    time_elapsed = now - work_start
    percent_gone = (time_elapsed.total_seconds() / total_duration.total_seconds()) * 100
    
    return percent_gone, 100 - percent_gone, "Work in Progress..."

# --- Drawing Function ---
def draw_hourglass(percent_gone):
    """Draws the hourglass frame and the animated sand."""
    # Calculate sand levels
    bottom_sand_height = (percent_gone / 100.0) * HGLASS_MAX_SAND_HEIGHT
    top_sand_height = HGLASS_MAX_SAND_HEIGHT - bottom_sand_height
    
    # --- Draw Hourglass Frame (Outline) ---
    # Top Bulb
    pygame.draw.polygon(screen, FRAME_COLOR, [
        (HGLASS_CENTER_X - HGLASS_TOP_WIDTH // 2, HGLASS_TOP_Y),
        (HGLASS_CENTER_X + HGLASS_TOP_WIDTH // 2, HGLASS_TOP_Y),
        (HGLASS_CENTER_X + HGLASS_NECK_WIDTH // 2, HGLASS_TOP_Y + HGLASS_MAX_SAND_HEIGHT),
        (HGLASS_CENTER_X - HGLASS_NECK_WIDTH // 2, HGLASS_TOP_Y + HGLASS_MAX_SAND_HEIGHT)
    ], 3) # 3 is the line thickness

    # Bottom Bulb
    pygame.draw.polygon(screen, FRAME_COLOR, [
        (HGLASS_CENTER_X - HGLASS_NECK_WIDTH // 2, HGLASS_BOTTOM_Y - HGLASS_MAX_SAND_HEIGHT),
        (HGLASS_CENTER_X + HGLASS_NECK_WIDTH // 2, HGLASS_BOTTOM_Y - HGLASS_MAX_SAND_HEIGHT),
        (HGLASS_CENTER_X + HGLASS_TOP_WIDTH // 2, HGLASS_BOTTOM_Y),
        (HGLASS_CENTER_X - HGLASS_TOP_WIDTH // 2, HGLASS_BOTTOM_Y)
    ], 3)

    # --- Draw Sand ---
    if bottom_sand_height > 0:
        # Calculate the width of the sand at the current level in the bottom bulb
        sand_ratio = bottom_sand_height / HGLASS_MAX_SAND_HEIGHT
        current_sand_width = HGLASS_NECK_WIDTH + (HGLASS_TOP_WIDTH - HGLASS_NECK_WIDTH) * sand_ratio
        
        # Bottom Sand Polygon
        pygame.draw.polygon(screen, SAND_COLOR, [
            (HGLASS_CENTER_X - HGLASS_NECK_WIDTH // 2, HGLASS_BOTTOM_Y - HGLASS_MAX_SAND_HEIGHT),
            (HGLASS_CENTER_X + HGLASS_NECK_WIDTH // 2, HGLASS_BOTTOM_Y - HGLASS_MAX_SAND_HEIGHT),
            (HGLASS_CENTER_X + current_sand_width // 2, HGLASS_BOTTOM_Y - bottom_sand_height),
            (HGLASS_CENTER_X - current_sand_width // 2, HGLASS_BOTTOM_Y - bottom_sand_height)
        ])

    if top_sand_height > 0:
        # Calculate the width of the sand at the current level in the top bulb
        sand_ratio = top_sand_height / HGLASS_MAX_SAND_HEIGHT
        current_sand_width = HGLASS_TOP_WIDTH - (HGLASS_TOP_WIDTH - HGLASS_NECK_WIDTH) * sand_ratio

        # Top Sand Polygon
        pygame.draw.polygon(screen, SAND_COLOR, [
            (HGLASS_CENTER_X - current_sand_width // 2, HGLASS_TOP_Y + top_sand_height),
            (HGLASS_CENTER_X + current_sand_width // 2, HGLASS_TOP_Y + top_sand_height),
            (HGLASS_CENTER_X + HGLASS_NECK_WIDTH // 2, HGLASS_TOP_Y + HGLASS_MAX_SAND_HEIGHT),
            (HGLASS_CENTER_X - HGLASS_NECK_WIDTH // 2, HGLASS_TOP_Y + HGLASS_MAX_SAND_HEIGHT)
        ])

# --- Main Application Loop ---
def main():
    running = True
    last_update_time = 0 # To avoid updating the time logic every single frame
    # Initialize variables
    percent_gone, percent_left, status = get_time_data()

    while running:
        # Event Handling
        for event in pygame.event.get():
            if event.type == pygame.QUIT:
                running = False
        
        current_time = pygame.time.get_ticks()
        # Update time logic only once per second for efficiency
        if current_time - last_update_time >= 1000:
            percent_gone, percent_left, status = get_time_data()
            last_update_time = current_time

        # --- Drawing ---
        screen.fill(BACKGROUND_COLOR)
        draw_hourglass(percent_gone)

        # --- Draw Text ---
        # Percentages
        text_gone = font_large.render(f"{percent_gone:.1f}%", True, SAND_COLOR)
        text_left = font_large.render(f"{percent_left:.1f}%", True, ACCENT_COLOR)
        screen.blit(text_gone, (SCREEN_WIDTH // 2 - text_gone.get_width() - 20, SCREEN_HEIGHT - 100))
        screen.blit(text_left, (SCREEN_WIDTH // 2 + 20, SCREEN_HEIGHT - 100))

        # Status Message
        status_text = font_medium.render(status, True, TEXT_COLOR)
        screen.blit(status_text, (SCREEN_WIDTH // 2 - status_text.get_width() // 2, 40))

        # Current Time
        time_str = datetime.datetime.now().strftime("%H:%M:%S")
        time_text = font_small.render(time_str, True, TEXT_COLOR)
        screen.blit(time_text, (SCREEN_WIDTH // 2 - time_text.get_width() // 2, SCREEN_HEIGHT - 30))

        # Update Display
        pygame.display.flip()
        clock.tick(FPS) # Limit the frame rate to 60 FPS

    pygame.quit()
    sys.exit()

if __name__ == '__main__':
    main()