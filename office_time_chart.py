import datetime
import matplotlib.pyplot as plt
import matplotlib.animation as animation

# --- Configuration ---
WORK_START_HOUR = 8
WORK_START_MINUTE = 0
WORK_END_HOUR = 20  # 8 PM in 24-hour format
WORK_END_MINUTE = 30

# --- Time Calculations ---
def get_time_data():
    """Calculates the percentage of time gone and left for the workday."""
    now = datetime.datetime.now()
    
    # Create datetime objects for today's work start and end times
    work_start = now.replace(hour=WORK_START_HOUR, minute=WORK_START_MINUTE, second=0, microsecond=0)
    work_end = now.replace(hour=WORK_END_HOUR, minute=WORK_END_MINUTE, second=0, microsecond=0)

    total_duration = work_end - work_start

    # Case 1: Before work starts
    if now < work_start:
        return 0, 100, "Workday has not started yet."

    # Case 2: After work ends
    if now > work_end:
        return 100, 0, "Workday is over! Go home."

    # Case 3: During work hours
    time_elapsed = now - work_start
    time_remaining = work_end - now

    percent_gone = (time_elapsed.total_seconds() / total_duration.total_seconds()) * 100
    percent_left = (time_remaining.total_seconds() / total_duration.total_seconds()) * 100
    
    return percent_gone, percent_left, "Work in Progress..."

# --- Plotting and Animation ---
# Set up the figure and axis
fig, ax = plt.subplots(figsize=(8, 8))
fig.canvas.manager.set_window_title('Office Time Tracker')

def update(frame):
    """This function is called for each frame of the animation."""
    ax.clear()  # Clear the previous plot
    
    # Get the latest data
    percent_gone, percent_left, status_text = get_time_data()
    
    # Data for the pie chart
    sizes = [percent_gone, percent_left]
    labels = [
        f'Time Gone\n({percent_gone:.1f}%)',
        f'Time Left\n({percent_left:.1f}%)'
    ]
    colors = ['#ff9999', '#66b3ff'] # A light red for 'gone', a light blue for 'left'
    explode = (0.05, 0)  # "Explode" the first slice (Time Gone) for emphasis

    # Create the pie chart
    wedges, texts, autotexts = ax.pie(sizes, 
                                      explode=explode, 
                                      labels=labels, 
                                      colors=colors, 
                                      autopct='', # We use custom labels instead
                                      startangle=90,
                                      textprops={'fontsize': 12})

    # Ensure the pie chart is a circle
    ax.axis('equal')  
    
    # Add a title
    ax.set_title('Office Time Progress (Real-time)', fontsize=16, fontweight='bold')
    
    # Add a status text at the bottom
    fig.text(0.5, 0.05, status_text, ha='center', fontsize=14, style='italic')
    
    # Add a timestamp
    current_time_str = datetime.datetime.now().strftime("%Y-%m-%d %H:%M:%S")
    fig.text(0.5, 0.01, f'Current Time: {current_time_str}', ha='center', fontsize=10)

# Create the animation
# interval=1000 means it will update every 1000 milliseconds (1 second)
ani = animation.FuncAnimation(fig, update, interval=1000)

# Display the plot
plt.show()