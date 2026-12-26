#import <AppKit/AppKit.h>
#import <ServiceManagement/ServiceManagement.h>
#import <Security/Security.h>
#import <Carbon/Carbon.h>

static NSDictionary *query(const char *account) {
    return @{(__bridge id)kSecClass: (__bridge id)kSecClassGenericPassword,
             (__bridge id)kSecAttrService: @"io.github.reedn1ght.NoteeBox.GoogleDrive",
             (__bridge id)kSecAttrAccount: [NSString stringWithUTF8String:account]};
}

int nb_store(const char *account, const void *bytes, int length) {
    @autoreleasepool {
        NSDictionary *key = query(account);
        NSDictionary *data = @{(__bridge id)kSecValueData: [NSData dataWithBytes:bytes length:length]};
        OSStatus status = SecItemUpdate((__bridge CFDictionaryRef)key, (__bridge CFDictionaryRef)data);
        if (status != errSecItemNotFound) return status;
        NSMutableDictionary *item = [key mutableCopy];
        [item addEntriesFromDictionary:data];
        return SecItemAdd((__bridge CFDictionaryRef)item, NULL);
    }
}

int nb_read(const char *account, void *target, int capacity, int *length) {
    @autoreleasepool {
        NSMutableDictionary *item = [query(account) mutableCopy];
        item[(__bridge id)kSecReturnData] = @YES;
        CFTypeRef result = NULL;
        OSStatus status = SecItemCopyMatching((__bridge CFDictionaryRef)item, &result);
        if (status != errSecSuccess) return status;
        NSData *bytes = CFBridgingRelease(result);
        if (bytes.length > capacity) return errSecParam;
        *length = (int)bytes.length;
        [bytes getBytes:target length:bytes.length];
        return errSecSuccess;
    }
}

int nb_forget(const char *account) {
    @autoreleasepool {
        OSStatus status = SecItemDelete((__bridge CFDictionaryRef)query(account));
        return status == errSecItemNotFound ? errSecSuccess : status;
    }
}

// Register only the requested shortcut. No event tap or input monitoring.
static EventHotKeyRef shortcut;
static EventHandlerRef handler;
static void (*pressed)(void);
static const EventHotKeyID identifier = { 'Ntbx', 1 };

static OSStatus keyHandler(EventHandlerCallRef next, EventRef event, void *context) {
    EventHotKeyID key;
    OSStatus status = GetEventParameter(event, kEventParamDirectObject, typeEventHotKeyID,
                                       NULL, sizeof(key), NULL, &key);
    if (status || key.signature != identifier.signature || key.id != identifier.id || !pressed)
        return eventNotHandledErr;
    pressed();
    return noErr;
}

void nb_unbind(void) {
    pressed = NULL;
    if (shortcut) { UnregisterEventHotKey(shortcut); shortcut = NULL; }
    if (handler) { RemoveEventHandler(handler); handler = NULL; }
}

int nb_bind(unsigned int key, unsigned int modifiers, void (*callback)(void)) {
    nb_unbind();
    EventTypeSpec type = { kEventClassKeyboard, kEventHotKeyPressed };
    OSStatus status = InstallApplicationEventHandler(keyHandler, 1, &type, NULL, &handler);
    if (status) return status;
    status = RegisterEventHotKey(key, modifiers, identifier, GetApplicationEventTarget(), 0, &shortcut);
    if (status) { nb_unbind(); return status; }
    pressed = callback;
    return noErr;
}

int nb_cursor(double *x, double *y) {
    CGEventRef event = CGEventCreate(NULL);
    if (!event) return 0;
    CGPoint point = CGEventGetLocation(event);
    CFRelease(event);
    *x = point.x;
    *y = point.y;
    return 1;
}

// A plain NSWindow activates NoteeBox, which can move the user to the
// desktop containing Settings. NonactivatingPanel must be set at init.
typedef void (*RingDismiss)(void);
@interface NBMenuPanel : NSPanel
@property(nonatomic, assign) RingDismiss dismiss;
@end
@implementation NBMenuPanel
- (BOOL)canBecomeKeyWindow { return YES; }
- (BOOL)canBecomeMainWindow { return NO; }
- (void)resignKeyWindow {
    [super resignKeyWindow];
    if (self.dismiss) self.dismiss();
}
@end

static const NSWindowCollectionBehavior ringBehavior =
    NSWindowCollectionBehaviorCanJoinAllSpaces |
    NSWindowCollectionBehaviorFullScreenAuxiliary |
    NSWindowCollectionBehaviorCanJoinAllApplications |
    NSWindowCollectionBehaviorTransient | NSWindowCollectionBehaviorIgnoresCycle;

void *nb_ring_show(void *handle, double x, double y, double size, RingDismiss dismiss) {
    NSView *view = (__bridge NSView *)handle;
    if (![NSThread isMainThread] || ![view isKindOfClass:NSView.class]) return NULL;
    // Carbon reports points downwards from the upper left of the primary screen.
    NSPoint location = NSMakePoint(x, NSMaxY(NSScreen.screens.firstObject.frame) - y);
    NSScreen *screen = NSScreen.mainScreen;
    for (NSScreen *candidate in NSScreen.screens)
        if (NSPointInRect(location, candidate.frame)) { screen = candidate; break; }
    NSRect work = screen.visibleFrame;
    size = MIN(size, MIN(work.size.width, work.size.height));
    NSRect frame = NSMakeRect(MAX(NSMinX(work), MIN(location.x - size/2, NSMaxX(work) - size)),
                              MAX(NSMinY(work), MIN(location.y - size/2, NSMaxY(work) - size)),
                              size, size);
    NBMenuPanel *panel = [[NBMenuPanel alloc] initWithContentRect:frame
        styleMask:NSWindowStyleMaskBorderless | NSWindowStyleMaskNonactivatingPanel
        backing:NSBackingStoreBuffered defer:NO];
    panel.releasedWhenClosed = NO;
    panel.floatingPanel = YES;
    panel.collectionBehavior = ringBehavior;
    panel.level = NSPopUpMenuWindowLevel;
    panel.becomesKeyOnlyIfNeeded = NO;
    panel.hidesOnDeactivate = NO;
    panel.opaque = NO;
    panel.hasShadow = NO;
    panel.backgroundColor = NSColor.clearColor;
    panel.animationBehavior = NSWindowAnimationBehaviorNone;
    panel.acceptsMouseMovedEvents = YES;
    view.frame = NSMakeRect(0, 0, size, size);
    view.autoresizingMask = NSViewWidthSizable | NSViewHeightSizable;
    panel.contentView = view;
    panel.dismiss = dismiss;
    [panel makeFirstResponder:view];
    [panel orderFrontRegardless];
    [panel makeKeyWindow];
    return (__bridge_retained void *)panel;
}

void nb_ring_close(void *handle) {
    NBMenuPanel *panel = (__bridge_transfer NBMenuPanel *)handle;
    panel.dismiss = NULL;
    [panel orderOut:nil];
    panel.contentView = nil;
    [panel close];
}

int nb_ring_visible(void *handle) {
    NBMenuPanel *panel = (__bridge NBMenuPanel *)handle;
    fprintf(stderr, "Ring visible=%d activeSpace=%d key=%d nonactivating=%d flags=%lu expected=%lu level=%ld expected=%ld width=%f\n",
        panel.isVisible, panel.isOnActiveSpace, panel.isKeyWindow,
        (panel.styleMask & NSWindowStyleMaskNonactivatingPanel) != 0, (unsigned long)panel.collectionBehavior,
        (unsigned long)ringBehavior, (long)panel.level, (long)NSPopUpMenuWindowLevel, panel.contentView.bounds.size.width);
    return panel.isVisible && panel.isOnActiveSpace &&
        (panel.styleMask & NSWindowStyleMaskNonactivatingPanel) &&
        (panel.collectionBehavior & ringBehavior) == ringBehavior &&
        panel.level == NSPopUpMenuWindowLevel && panel.contentView.bounds.size.width > 0;
}

static BOOL loginLaunch;
static id launchObserver;
void nb_watch_login(void) {
    launchObserver = [NSNotificationCenter.defaultCenter
        addObserverForName:NSApplicationDidFinishLaunchingNotification object:nil queue:nil
        usingBlock:^(NSNotification *notification) {
            NSAppleEventDescriptor *event = NSAppleEventManager.sharedAppleEventManager.currentAppleEvent;
            loginLaunch = event.eventID == kAEOpenApplication &&
                [event paramDescriptorForKeyword:keyAEPropData].enumCodeValue == keyAELaunchedAsLogInItem;
            [NSNotificationCenter.defaultCenter removeObserver:launchObserver];
            launchObserver = nil;
        }];
}

int nb_login_launch(void) { return loginLaunch; }
int nb_login_status(void) {
    switch (SMAppService.mainAppService.status) {
        case SMAppServiceStatusEnabled: return 1;
        case SMAppServiceStatusRequiresApproval: return 2;
        case SMAppServiceStatusNotRegistered: return 0;
        default: return -1;
    }
}

int nb_login_set(int enabled) {
    NSError *error = nil;
    SMAppService *service = SMAppService.mainAppService;
    BOOL ok = enabled ? [service registerAndReturnError:&error] : [service unregisterAndReturnError:&error];
    if (!ok) NSLog(@"Login item change failed (%@ %ld)", error.domain, (long)error.code);
    int status = nb_login_status();
    return ok || status == 2 ? status : -1;
}

void nb_login_settings(void) {
    [SMAppService openSystemSettingsLoginItems];
}
