#import <AppKit/AppKit.h>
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

// Only the short-lived ring window gets overlay behavior.
int nb_ring_window(void *handle, int configure) {
    if (!handle || ![NSThread isMainThread]) return 0;
    id object = (__bridge id)handle;
    NSWindow *window = [object isKindOfClass:NSView.class] ? [object window] : object;
    if (![window isKindOfClass:NSWindow.class]) return 0;

    // Deployment target 14.0 includes the Stage Manager behavior (macOS 13).
    NSWindowCollectionBehavior flags = NSWindowCollectionBehaviorCanJoinAllSpaces |
        NSWindowCollectionBehaviorFullScreenAuxiliary |
        NSWindowCollectionBehaviorCanJoinAllApplications |
        NSWindowCollectionBehaviorTransient | NSWindowCollectionBehaviorIgnoresCycle;
    if (configure) {
        window.collectionBehavior = flags;
        window.level = NSPopUpMenuWindowLevel;
        window.hidesOnDeactivate = NO;
        if (window.visible) [window orderFrontRegardless];
    }
    return (window.collectionBehavior & flags) == flags &&
           window.level == NSPopUpMenuWindowLevel;
}
