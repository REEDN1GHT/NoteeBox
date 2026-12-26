// CI-only foreground application. Observe a real full-screen Space from
// outside NoteeBox, without accessibility permissions or injected keystrokes.
#import <AppKit/AppKit.h>
#import <unistd.h>

@interface Probe : NSObject <NSWindowDelegate>
@property(strong) NSWindow *window;
@end
@implementation Probe
- (void)windowDidEnterFullScreen:(NSNotification *)note {
    CGRect screen = CGDisplayBounds(CGMainDisplayID());
    CGWarpMouseCursorPosition(CGPointMake(CGRectGetMidX(screen), CGRectGetMidY(screen)));
    puts("FULLSCREEN");
    fflush(stdout);
    dispatch_async(dispatch_get_global_queue(QOS_CLASS_DEFAULT, 0), ^{
        int pid = 0;
        if (scanf("%d", &pid) != 1) exit(3);
        dispatch_async(dispatch_get_main_queue(), ^{
            if (!self.window.isOnActiveSpace || !NSApp.isActive ||
                !(self.window.styleMask & NSWindowStyleMaskFullScreen)) exit(4);
            NSArray *windows = CFBridgingRelease(CGWindowListCopyWindowInfo(
                kCGWindowListOptionOnScreenOnly | kCGWindowListExcludeDesktopElements, kCGNullWindowID));
            CGPoint mouse = NSEvent.mouseLocation;
            mouse.y = NSMaxY(NSScreen.screens.firstObject.frame) - mouse.y;
            // Windows are listed front to back. The ring must cover the
            // pointer and precede this app's full-screen document.
            BOOL found = NO;
            for (NSDictionary *info in windows) {
                if ([info[(id)kCGWindowNumber] integerValue] == self.window.windowNumber)
                    exit(found ? 0 : 5);
                if ([info[(id)kCGWindowOwnerPID] intValue] != pid ||
                    [info[(id)kCGWindowLayer] intValue] != NSPopUpMenuWindowLevel) continue;
                CGRect bounds;
                if (CGRectMakeWithDictionaryRepresentation((__bridge CFDictionaryRef)info[(id)kCGWindowBounds], &bounds)
                    && CGRectContainsPoint(bounds, mouse)) found = YES;
            }
            exit(6);
        });
    });
}
@end

int main(void) {
    @autoreleasepool {
        [NSApplication sharedApplication];
        [NSApp setActivationPolicy:NSApplicationActivationPolicyRegular];
        [NSApp finishLaunching];
        __attribute__((objc_precise_lifetime)) Probe *probe = [Probe new];
        probe.window = [[NSWindow alloc] initWithContentRect:NSMakeRect(0,0,600,400)
            styleMask:NSWindowStyleMaskTitled | NSWindowStyleMaskResizable | NSWindowStyleMaskClosable
            backing:NSBackingStoreBuffered defer:NO];
        probe.window.delegate = probe;
        probe.window.collectionBehavior = NSWindowCollectionBehaviorFullScreenPrimary;
        [probe.window center];
        [probe.window makeKeyAndOrderFront:nil];
        [NSApp activateIgnoringOtherApps:YES];
        dispatch_after(dispatch_time(DISPATCH_TIME_NOW, NSEC_PER_SEC), dispatch_get_main_queue(), ^{
            [probe.window toggleFullScreen:nil];
        });
        alarm(24);
        [NSApp run];
    }
    return 7;
}
