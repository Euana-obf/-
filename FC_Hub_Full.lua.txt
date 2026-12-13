local KEYS = {
    "tester1",
    "kimgyeolmin",
    "vip3abc",
}

local given = getgenv().script_key or _G.script_key or script_key
local ok = false
for _, k in ipairs(KEYS) do
    if given == k then ok = true break end
end

if not ok then
    pcall(function()
        game:GetService("StarterGui"):SetCore("SendNotification", {
            Title = "FC",
            Text = "Invalid key",
            Duration = 4
        })
    end)
    return
end

getgenv().FC = getgenv().FC or {}
local _D = getgenv().FC

local function _1(...)
    local a = {...}
    local b = ""
    for i = 1, #a do
        b = b .. string.char(a[i])
    end
    return b
end

local _2 = game.GetService
local _3 = _2(game, _1(80,108,97,121,101,114,115))
local _4 = _2(game, _1(82,117,110,83,101,114,118,105,99,101))
local _5 = _2(game, _1(85,115,101,114,73,110,112,117,116,83,101,114,118,105,99,101))
local _6 = _2(game, _1(83,116,97,114,116,101,114,71,117,105))
local _7 = _2(game, _1(87,111,114,107,115,112,97,99,101))
local _8 = _2(game, _1(72,116,116,112,83,101,114,118,105,99,101))
local _9 = _2(game, _1(67,111,114,101,71,117,105))

local _A = _3.LocalPlayer
local _B = _7.CurrentCamera
local _C = _A:GetMouse()

local _E = _1(70,67,95,72,117,98,95,67,111,110,102,105,103,46,106,115,111,110)
local _F = _1(70,67,95,72,117,98,95,77,97,105,110,46,108,117,97)
local _G = _1(70,67,95,72,117,98,95,65,117,116,111,69,120,101,99,117,116,101,46,108,117,97)

local function _H(t)
    if type(t) ~= "table" then return t end
    local n = {}
    for k, v in next, t do
        n[k] = _H(v)
    end
    return n
end

local _I = {
    ESP = true, ESPBox = true, ESPName = true, ESPDist = true,
    ESPTeamCheck = false, ShowAlly = true,
    Aimbot = true, SilentAim = true, AimPart = _1(72,101,97,100),
    FOV = 180, Smooth = 0.25,
    TeamCheck = true, VisibleCheck = false, ShowFOV = true, NoRecoil = true,
    AutoLoad = true, AutoExecute = false,
    EnemyColor = {255, 60, 60}, AllyColor = {60, 255, 120},
    Keys = {Aim = _1(86), NoRecoil = _1(78), Menu = _1(82,105,103,104,116,83,104,105,102,116)},
}

for k, v in next, _H(_I) do
    if _D[k] == nil then _D[k] = v end
end
_D.Keys = _D.Keys or _H(_I.Keys)
for k, v in next, _I.Keys do
    if _D.Keys[k] == nil then _D.Keys[k] = v end
end

local function _J(c)
    if typeof(c) == "Color3" then return c end
    return Color3.fromRGB(c[1] or 255, c[2] or 255, c[3] or 255)
end

local function _K(t, m)
    pcall(function()
        _6:SetCore(_1(83,101,110,100,78,111,116,105,102,105,99,97,116,105,111,110), {
            Title = t, Text = m, Duration = 2
        })
    end)
end

local _L = {}
for _, e in next, Enum.KeyCode:GetEnumItems() do
    _L[e.Name] = e
end
local function _M(n)
    return _L[n] or Enum.KeyCode.V
end

local function _N()
    return {
        "autoexec/" .. _G,
        "Autoexec/" .. _G,
        "AutoExec/" .. _G,
        "workspace/autoexec/" .. _G,
        _G,
    }
end

local function _O()
    if not writefile then return false end
    local s = [[
task.defer(function()
    task.wait(1.2)
    if readfile and isfile and isfile("FC_Hub_Main.lua") then
        local f, e = loadstring(readfile("FC_Hub_Main.lua"))
        if f then f() end
    end
end)
]]
    for _, p in next, _N() do
        if pcall(function() writefile(p, s) end) then
            _K("AE", "ok")
            return true
        end
    end
    return false
end

local function _P()
    if not delfile then return end
    for _, p in next, _N() do
        pcall(function()
            if isfile and isfile(p) then delfile(p) end
        end)
    end
end

local function _Q()
    local d = {
        AutoLoad = _D.AutoLoad, AutoExecute = _D.AutoExecute,
        ESP = _D.ESP, ESPBox = _D.ESPBox, ESPName = _D.ESPName, ESPDist = _D.ESPDist,
        ESPTeamCheck = _D.ESPTeamCheck, ShowAlly = _D.ShowAlly,
        Aimbot = _D.Aimbot, SilentAim = _D.SilentAim, FOV = _D.FOV, Smooth = _D.Smooth,
        TeamCheck = _D.TeamCheck, VisibleCheck = _D.VisibleCheck,
        ShowFOV = _D.ShowFOV, NoRecoil = _D.NoRecoil,
        EnemyColor = _D.EnemyColor, AllyColor = _D.AllyColor, Keys = _D.Keys,
    }
    local ok, j = pcall(function() return _8:JSONEncode(d) end)
    if not ok then return end
    if writefile then
        pcall(function() writefile(_E, j) end)
        _K("C", "S")
    else
        getgenv().FC_CONFIG_BACKUP = j
    end
    if _D.AutoExecute then _O() else _P() end
end

local function _R(s)
    local j
    if readfile and isfile and isfile(_E) then
        pcall(function() j = readfile(_E) end)
    end
    if not j then j = getgenv().FC_CONFIG_BACKUP end
    if not j then return false end
    local ok, d = pcall(function() return _8:JSONDecode(j) end)
    if not ok or type(d) ~= "table" then return false end
    for k, v in next, d do
        if k == "Keys" and type(v) == "table" then
            _D.Keys = _D.Keys or {}
            for a, b in next, v do _D.Keys[a] = b end
        else
            _D[k] = v
        end
    end
    if not s then _K("C", "L") end
    return true
end

do
    local j
    if readfile and isfile and isfile(_E) then
        pcall(function() j = readfile(_E) end)
    end
    if not j then j = getgenv().FC_CONFIG_BACKUP end
    if j then
        local ok, d = pcall(function() return _8:JSONDecode(j) end)
        if ok and type(d) == "table" then
            local a = d.AutoLoad
            if a == nil then a = true end
            if a then _R(true) end
        end
    end
end

pcall(function()
    for _, n in next, {_1(70,67,95,69,83,80,65,105,109), _1(70,67,95,72,117,98)} do
        local o = _9:FindFirstChild(n)
        if o then o:Destroy() end
    end
end)

local function _S(p)
    local c = p.Character
    if not c then return false end
    local h = c:FindFirstChildOfClass("Humanoid")
    local d = c:FindFirstChild("Head")
    local r = c:FindFirstChild("HumanoidRootPart")
    if not h or not d or not r or h.Health <= 0 then return false end
    return true, c, h, d, r
end

local function _T(p)
    if _A.Team and p.Team and _A.Team == p.Team then return true end
    if _A.TeamColor and p.TeamColor and _A.TeamColor == p.TeamColor then return true end
    return false
end

local function _U(a, b)
    if not _D.VisibleCheck then return true end
    local r = RaycastParams.new()
    r.FilterType = Enum.RaycastFilterType.Exclude
    r.FilterDescendantsInstances = {_A.Character, _B}
    local x = _7:Raycast(a, b - a, r)
    if not x then return true end
    return x.Instance:FindFirstAncestorOfClass("Model") ~= nil
end

local _V = Instance.new("Folder")
_V.Name = "FC_ESPAim"
_V.Parent = _9

local _W = {}
local _X = pcall(function() return Drawing.new end)

local function _Y(p)
    local d = _W[p]
    if not d then return end
    for _, x in next, d do
        pcall(function()
            if x.Remove then x:Remove() else x:Destroy() end
        end)
    end
    _W[p] = nil
end

local function _Z(p)
    if _W[p] then return _W[p] end
    local d = {}
    if _X then
        d.a = Drawing.new("Square")
        d.a.Thickness = 1.5
        d.a.Filled = false
        d.a.Visible = false
        d.b = Drawing.new("Text")
        d.b.Size = 14
        d.b.Center = true
        d.b.Outline = true
        d.b.Visible = false
        d.c = Drawing.new("Text")
        d.c.Size = 12
        d.c.Center = true
        d.c.Outline = true
        d.c.Color = Color3.fromRGB(220, 220, 220)
        d.c.Visible = false
        d.d = Drawing.new("Text")
        d.d.Size = 12
        d.d.Center = true
        d.d.Outline = true
        d.d.Visible = false
    else
        local g = Instance.new("BillboardGui")
        g.AlwaysOnTop = true
        g.Size = UDim2.new(0, 160, 0, 54)
        g.StudsOffset = Vector3.new(0, 3.4, 0)
        g.Parent = _V
        local n = Instance.new("TextLabel")
        n.BackgroundTransparency = 1
        n.Size = UDim2.new(1, 0, 0.33, 0)
        n.Font = Enum.Font.GothamBold
        n.TextSize = 14
        n.TextStrokeTransparency = 0.4
        n.Parent = g
        local m = Instance.new("TextLabel")
        m.BackgroundTransparency = 1
        m.Size = UDim2.new(1, 0, 0.33, 0)
        m.Position = UDim2.new(0, 0, 0.33, 0)
        m.Font = Enum.Font.Gotham
        m.TextSize = 12
        m.TextColor3 = Color3.fromRGB(200, 200, 200)
        m.TextStrokeTransparency = 0.5
        m.Parent = g
        local h = Instance.new("TextLabel")
        h.BackgroundTransparency = 1
        h.Size = UDim2.new(1, 0, 0.33, 0)
        h.Position = UDim2.new(0, 0, 0.66, 0)
        h.Font = Enum.Font.Gotham
        h.TextSize = 12
        h.TextStrokeTransparency = 0.5
        h.Parent = g
        d.e, d.f, d.g, d.h = g, n, m, h
        d.a = Instance.new("BoxHandleAdornment")
        d.a.AlwaysOnTop = true
        d.a.ZIndex = 10
        d.a.Size = Vector3.new(4, 6, 1)
        d.a.Transparency = 0.5
        d.a.Parent = _V
    end
    _W[p] = d
    return d
end

local function __()
    local ec, ac = _J(_D.EnemyColor), _J(_D.AllyColor)
    for _, p in next, _3:GetPlayers() do
        if p == _A then continue end
        local al, ch, hu, hd, hr = _S(p)
        local ay = _T(p)
        local d = _W[p]
        local function hi()
            if not d then return end
            if _X then
                d.a.Visible = false
                d.b.Visible = false
                d.c.Visible = false
                d.d.Visible = false
            else
                if d.e then d.e.Adornee = nil end
                if d.a then d.a.Adornee = nil end
            end
        end
        if not _D.ESP or not al then hi() continue end
        if ay and (_D.ESPTeamCheck or not _D.ShowAlly) then hi() continue end
        local co = ay and ac or ec
        d = _Z(p)
        local di = 0
        if _A.Character and _A.Character:FindFirstChild("HumanoidRootPart") then
            di = (hr.Position - _A.Character.HumanoidRootPart.Position).Magnitude
        end
        local ht = math.floor(hu.Health) .. "/" .. math.floor(hu.MaxHealth)
        local tg = ay and "[A] " or "[E] "
        if _X then
            local t = hr.Position + Vector3.new(0, 3.2, 0)
            local b = hr.Position - Vector3.new(0, 3, 0)
            local st = _B:WorldToViewportPoint(t)
            local sb = _B:WorldToViewportPoint(b)
            local sh, on = _B:WorldToViewportPoint(hr.Position)
            if on and sh.Z > 0 then
                local h = math.abs(st.Y - sb.Y)
                local w = h * 0.55
                local cx, cy = sh.X, (st.Y + sb.Y) * 0.5
                d.a.Color = co
                d.a.Size = Vector2.new(w, h)
                d.a.Position = Vector2.new(cx - w / 2, cy - h / 2)
                d.a.Visible = _D.ESPBox
                d.b.Color = co
                d.b.Text = _D.ESPName and (tg .. p.Name) or ""
                d.b.Position = Vector2.new(cx, st.Y - 18)
                d.b.Visible = _D.ESPName
                d.c.Text = _D.ESPDist and (math.floor(di) .. "m") or ""
                d.c.Position = Vector2.new(cx, sb.Y + 2)
                d.c.Visible = _D.ESPDist
                d.d.Color = co
                d.d.Text = ht
                d.d.Position = Vector2.new(cx, sb.Y + 16)
                d.d.Visible = true
            else
                hi()
            end
        else
            d.e.Adornee = hd
            d.f.TextColor3 = co
            d.f.Text = _D.ESPName and (tg .. p.Name) or ""
            d.g.Text = _D.ESPDist and (math.floor(di) .. "s") or ""
            d.h.TextColor3 = co
            d.h.Text = ht
            d.a.Color3 = co
            d.a.Adornee = _D.ESPBox and hr or nil
        end
    end
end

_3.PlayerRemoving:Connect(_Y)

local _fov
if _X then
    _fov = Drawing.new("Circle")
    _fov.Thickness = 1
    _fov.Filled = false
    _fov.NumSides = 64
    _fov.Color = Color3.fromRGB(0, 255, 160)
    _fov.Visible = false
end

local _tgt = nil

local function _cls()
    local best, bd = nil, _D.FOV
    local ctr = Vector2.new(_B.ViewportSize.X / 2, _B.ViewportSize.Y / 2)
    for _, p in next, _3:GetPlayers() do
        if p == _A then continue end
        if _D.TeamCheck and _T(p) then continue end
        local al, ch, hu, hd = _S(p)
        if not al then continue end
        local pt = ch:FindFirstChild(_D.AimPart) or hd
        if not pt then continue end
        local sp, on = _B:WorldToViewportPoint(pt.Position)
        if not on or sp.Z < 0 then continue end
        if not _U(_B.CFrame.Position, pt.Position) then continue end
        local dd = (Vector2.new(sp.X, sp.Y) - ctr).Magnitude
        if dd < bd then
            bd = dd
            best = pt
        end
    end
    return best
end

local _sh = false
local function _sil()
    if _sh then return end
    _sh = true
    local mt = getrawmetatable(game)
    local oi = mt.__index
    setreadonly(mt, false)
    mt.__index = newcclosure(function(self, key)
        if _D.SilentAim and _tgt then
            if self == _C then
                if key == "Hit" or key == "hit" then return _tgt.CFrame end
                if key == "Target" or key == "target" then return _tgt end
                if key == "UnitRay" then
                    local o = _B.CFrame.Position
                    return Ray.new(o, (_tgt.Position - o).Unit * 1000)
                end
            end
        end
        return oi(self, key)
    end)
    setreadonly(mt, true)
    if hookmetamethod then
        local old
        old = hookmetamethod(game, "__namecall", newcclosure(function(self, ...)
            local m = getnamecallmethod()
            if _D.SilentAim and _tgt then
                if m == "FindPartOnRay" or m == "FindPartOnRayWithIgnoreList" or m == "FindPartOnRayWithWhitelist" then
                    local a = {...}
                    a[1] = Ray.new(_B.CFrame.Position, _tgt.Position - _B.CFrame.Position)
                    return old(self, unpack(a))
                end
                if m == "Raycast" and self == _7 then
                    local a = {...}
                    if typeof(a[1]) == "Vector3" then
                        a[2] = _tgt.Position - a[1]
                        return old(self, unpack(a))
                    end
                end
            end
            return old(self, ...)
        end))
    end
end
pcall(_sil)

local _recoilHooked = false
local function enableNoRecoil()
    if _recoilHooked then return true end
    if type(hookfunction) ~= "function" then return false end
    local ok, Logic = pcall(function()
        return game:GetService("ReplicatedStorage"):WaitForChild("Shared"):WaitForChild("Logic")
    end)
    if not ok or not Logic then return false end

    local okRecoil, Recoil = pcall(require, Logic:WaitForChild("Recoil"))
    if okRecoil and type(Recoil) == "table" then
        if type(Recoil.offset) == "function" then hookfunction(Recoil.offset, function() return 0, 0 end) end
        if type(Recoil.sampleCurve) == "function" then hookfunction(Recoil.sampleCurve, function() return 0 end) end
        if type(Recoil.nextShotInBurst) == "function" then hookfunction(Recoil.nextShotInBurst, function() return 1 end) end
    end

    local okCam, CameraRecoil = pcall(require, Logic:WaitForChild("CameraRecoil"))
    if okCam and type(CameraRecoil) == "table" then
        if type(CameraRecoil.popAmplitude) == "function" then hookfunction(CameraRecoil.popAmplitude, function() return 0 end) end
        if type(CameraRecoil.popAt) == "function" then hookfunction(CameraRecoil.popAt, function() return 0 end) end
        if type(CameraRecoil.kick) == "function" then
            hookfunction(CameraRecoil.kick, function(tuning, pattern, state, seed, aimed)
                return { state = state, pattern = pattern, tuning = tuning, seed = seed, aimed = aimed, pitchPop = 0, yawPop = 0 }
            end)
        end
        if type(CameraRecoil.offsetAt) == "function" then hookfunction(CameraRecoil.offsetAt, function() return 0, 0 end) end
    end
    _recoilHooked = true
    return true
end

if _D.NoRecoil then task.defer(enableNoRecoil) end

local _pl = _B.CFrame.LookVector
local _fr = false
_5.InputBegan:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 then _fr = true end
end)
_5.InputEnded:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 then _fr = false end
end)

_4.RenderStepped:Connect(function()
    __()
    if _fov then
        _fov.Visible = _D.ShowFOV and (_D.Aimbot or _D.SilentAim)
        _fov.Radius = _D.FOV
        _fov.Position = Vector2.new(_B.ViewportSize.X / 2, _B.ViewportSize.Y / 2)
    end
    local held = _5:IsKeyDown(_M(_D.Keys.Aim))
    local tg = nil
    if (_D.Aimbot or _D.SilentAim) and (held or _D.SilentAim) then tg = _cls() end
    _tgt = tg
    if _D.Aimbot and held and tg then
        local g = CFrame.new(_B.CFrame.Position, tg.Position)
        _B.CFrame = _D.Smooth <= 0 and g or _B.CFrame:Lerp(g, math.clamp(1 - _D.Smooth, 0.05, 1))
    end
    if _D.NoRecoil and not _recoilHooked then enableNoRecoil() end
    _pl = _B.CFrame.LookVector
end)

-- Skin Changer (safe)
local UNIVERSE = 10768266283
local WAIT_SECONDS = 8

local function trySkinChanger()
    if game.GameId ~= UNIVERSE then
        warn("Skin changer: wrong universe")
        return
    end
    if not game:IsLoaded() then game.Loaded:Wait() end

    local Players = game:GetService("Players")
    local ReplicatedStorage = game:GetService("ReplicatedStorage")

    local function find(root, ...)
        local current = root
        for _, name in ipairs({...}) do
            if not current then return nil end
            local child = current:FindFirstChild(name) or current:WaitForChild(name, WAIT_SECONDS)
            if not child then return nil end
            current = child
        end
        return current
    end

    local shared = find(ReplicatedStorage, "Shared", "Config")
    if not shared then
        warn("Skin changer: Shared.Config missing")
        return
    end

    local catalogMod = find(shared, "SkinCatalog")
    local modelsMod = find(shared, "SkinModels")
    local stateMod = find(Players.LocalPlayer, "PlayerScripts", "Client", "Controllers", "SkinState")
    if not catalogMod or not modelsMod or not stateMod then
        warn("Skin changer: required modules missing")
        return
    end

    local ok, catalog = pcall(require, catalogMod)
    if not ok or type(catalog) ~= "table" then return end
    local ok2, models = pcall(require, modelsMod)
    if not ok2 or type(models) ~= "table" then return end
    local ok3, state = pcall(require, stateMod)
    if not ok3 or type(state) ~= "table" then return end

    local weapons, byId = {}, {}
    if type(models.entries) == "table" and type(catalog.byId) == "table" then
        for _, entry in ipairs(models.entries) do
            local definition = catalog.byId[entry.skinId]
            if definition and definition.weaponId == entry.weaponId then
                local weapon = byId[entry.weaponId]
                if not weapon then
                    local standard = catalog.byId[catalog.standardByWeapon and catalog.standardByWeapon[entry.weaponId]]
                    weapon = {
                        id = entry.weaponId,
                        label = (entry.weaponId == "AK" and "Vandal") or entry.weaponId,
                        skins = { { name = "Default", image = standard and standard.iconAssetId or "" } },
                    }
                    byId[entry.weaponId] = weapon
                    table.insert(weapons, weapon)
                end
                table.insert(weapon.skins, {
                    id = entry.skinId,
                    name = definition.displayName or "Skin",
                    image = definition.iconAssetId or "",
                })
            end
        end
        table.sort(weapons, function(a, b) return a.label < b.label end)
    end

    if #weapons == 0 then
        warn("Skin changer: no skins found")
        return
    end

    local selected = {}
    local original = state.get
    if type(original) ~= "function" then return end

    local function replacement()
        local snapshot = original()
        if snapshot and type(snapshot.equipped) == "table" then
            for weaponId, skinId in pairs(selected) do
                snapshot.equipped[weaponId] = skinId
            end
        end
        return snapshot
    end

    local function refresh()
        local snapshot = state.get()
        if snapshot and state.changed and state.changed.Fire then
            state.changed:Fire(snapshot)
        end
    end

    getgenv().FC_SkinSelected = selected
    getgenv().FC_SkinRefresh = refresh
    getgenv().FC_SkinWeapons = weapons
    state.get = replacement

    print("[FC] Skin changer ready")
end

task.defer(trySkinChanger)

-- UI
local sg = Instance.new("ScreenGui")
sg.Name = "FC_Hub"
sg.ResetOnSpawn = false
sg.Parent = _9

local main = Instance.new("Frame")
main.Size = UDim2.new(0, 420, 0, 500)
main.Position = UDim2.new(0.02, 0, 0.12, 0)
main.BackgroundColor3 = Color3.fromRGB(12, 12, 16)
main.BorderSizePixel = 0
main.Parent = sg
Instance.new("UICorner", main).CornerRadius = UDim.new(0, 10)

local top = Instance.new("Frame")
top.Size = UDim2.new(1, 0, 0, 36)
top.BackgroundColor3 = Color3.fromRGB(20, 20, 26)
top.BorderSizePixel = 0
top.Parent = main
Instance.new("UICorner", top).CornerRadius = UDim.new(0, 10)

local title = Instance.new("TextLabel")
title.Size = UDim2.new(1, -40, 1, 0)
title.Position = UDim2.new(0, 12, 0, 0)
title.BackgroundTransparency = 1
title.Text = "FC"
title.Font = Enum.Font.GothamBold
title.TextSize = 15
title.TextXAlignment = Enum.TextXAlignment.Left
title.TextColor3 = Color3.fromRGB(0, 255, 140)
title.Parent = top

local close = Instance.new("TextButton")
close.Size = UDim2.new(0, 28, 0, 28)
close.Position = UDim2.new(1, -32, 0, 4)
close.BackgroundColor3 = Color3.fromRGB(40, 22, 22)
close.Text = "X"
close.Font = Enum.Font.GothamBold
close.TextSize = 14
close.TextColor3 = Color3.fromRGB(255, 90, 90)
close.BorderSizePixel = 0
close.Parent = top
Instance.new("UICorner", close).CornerRadius = UDim.new(0, 6)
close.MouseButton1Click:Connect(function() sg.Enabled = false end)

local tab = Instance.new("Frame")
tab.Size = UDim2.new(1, -12, 0, 32)
tab.Position = UDim2.new(0, 6, 0, 42)
tab.BackgroundTransparency = 1
tab.Parent = main

local bc = Instance.new("TextButton")
bc.Size = UDim2.new(0.33, -2, 1, 0)
bc.BackgroundColor3 = Color3.fromRGB(0, 160, 100)
bc.Text = "Combat"
bc.Font = Enum.Font.GothamBold
bc.TextSize = 12
bc.TextColor3 = Color3.fromRGB(255, 255, 255)
bc.BorderSizePixel = 0
bc.Parent = tab
Instance.new("UICorner", bc).CornerRadius = UDim.new(0, 6)

local bs = Instance.new("TextButton")
bs.Size = UDim2.new(0.33, -2, 1, 0)
bs.Position = UDim2.new(0.33, 1, 0, 0)
bs.BackgroundColor3 = Color3.fromRGB(30, 30, 38)
bs.Text = "Settings"
bs.Font = Enum.Font.GothamBold
bs.TextSize = 12
bs.TextColor3 = Color3.fromRGB(200, 200, 200)
bs.BorderSizePixel = 0
bs.Parent = tab
Instance.new("UICorner", bs).CornerRadius = UDim.new(0, 6)

local bsk = Instance.new("TextButton")
bsk.Size = UDim2.new(0.34, -2, 1, 0)
bsk.Position = UDim2.new(0.66, 1, 0, 0)
bsk.BackgroundColor3 = Color3.fromRGB(30, 30, 38)
bsk.Text = "Skin"
bsk.Font = Enum.Font.GothamBold
bsk.TextSize = 12
bsk.TextColor3 = Color3.fromRGB(200, 200, 200)
bsk.BorderSizePixel = 0
bsk.Parent = tab
Instance.new("UICorner", bsk).CornerRadius = UDim.new(0, 6)

local function page()
    local sf = Instance.new("ScrollingFrame")
    sf.Size = UDim2.new(1, -12, 1, -86)
    sf.Position = UDim2.new(0, 6, 0, 80)
    sf.BackgroundTransparency = 1
    sf.BorderSizePixel = 0
    sf.ScrollBarThickness = 3
    sf.AutomaticCanvasSize = Enum.AutomaticSize.Y
    sf.CanvasSize = UDim2.new(0, 0, 0, 0)
    sf.Visible = false
    sf.Parent = main
    local ly = Instance.new("UIListLayout")
    ly.Padding = UDim.new(0, 6)
    ly.SortOrder = Enum.SortOrder.LayoutOrder
    ly.Parent = sf
    local pd = Instance.new("UIPadding")
    pd.PaddingBottom = UDim.new(0, 12)
    pd.Parent = sf
    return sf
end

local pc, ps, psk = page(), page(), page()
pc.Visible = true

local function sel(w)
    pc.Visible = w == "c"
    ps.Visible = w == "s"
    psk.Visible = w == "sk"
    bc.BackgroundColor3 = w == "c" and Color3.fromRGB(0, 160, 100) or Color3.fromRGB(30, 30, 38)
    bs.BackgroundColor3 = w == "s" and Color3.fromRGB(0, 160, 100) or Color3.fromRGB(30, 30, 38)
    bsk.BackgroundColor3 = w == "sk" and Color3.fromRGB(0, 160, 100) or Color3.fromRGB(30, 30, 38)
    bc.TextColor3 = w == "c" and Color3.fromRGB(255, 255, 255) or Color3.fromRGB(200, 200, 200)
    bs.TextColor3 = w == "s" and Color3.fromRGB(255, 255, 255) or Color3.fromRGB(200, 200, 200)
    bsk.TextColor3 = w == "sk" and Color3.fromRGB(255, 255, 255) or Color3.fromRGB(200, 200, 200)
end
bc.MouseButton1Click:Connect(function() sel("c") end)
bs.MouseButton1Click:Connect(function() sel("s") end)
bsk.MouseButton1Click:Connect(function() sel("sk") end)

local ord = 0
local function no() ord = ord + 1 return ord end

local function sec(p, t)
    local l = Instance.new("TextLabel")
    l.LayoutOrder = no()
    l.Size = UDim2.new(1, -4, 0, 22)
    l.BackgroundTransparency = 1
    l.Text = t
    l.Font = Enum.Font.GothamBold
    l.TextSize = 13
    l.TextColor3 = Color3.fromRGB(0, 220, 140)
    l.TextXAlignment = Enum.TextXAlignment.Left
    l.Parent = p
end

local function tog(p, n, k)
    local b = Instance.new("TextButton")
    b.LayoutOrder = no()
    b.Size = UDim2.new(1, -4, 0, 30)
    b.BackgroundColor3 = _D[k] and Color3.fromRGB(18, 55, 36) or Color3.fromRGB(28, 28, 36)
    b.BorderSizePixel = 0
    b.Text = "  " .. n .. "  [" .. (_D[k] and "ON" or "OFF") .. "]"
    b.Font = Enum.Font.Gotham
    b.TextSize = 13
    b.TextColor3 = Color3.fromRGB(220, 220, 220)
    b.TextXAlignment = Enum.TextXAlignment.Left
    b.Parent = p
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 6)
    b.MouseButton1Click:Connect(function()
        _D[k] = not _D[k]
        b.Text = "  " .. n .. "  [" .. (_D[k] and "ON" or "OFF") .. "]"
        b.BackgroundColor3 = _D[k] and Color3.fromRGB(18, 55, 36) or Color3.fromRGB(28, 28, 36)
        if k == "NoRecoil" and _D.NoRecoil then enableNoRecoil() end
        if k == "AutoExecute" then
            if _D.AutoExecute then _O() else _P() end
            _Q()
        end
    end)
end

local function sld(p, n, k, mn, mx, st)
    local h = Instance.new("Frame")
    h.LayoutOrder = no()
    h.Size = UDim2.new(1, -4, 0, 48)
    h.BackgroundColor3 = Color3.fromRGB(28, 28, 36)
    h.BorderSizePixel = 0
    h.Parent = p
    Instance.new("UICorner", h).CornerRadius = UDim.new(0, 6)
    local lb = Instance.new("TextLabel")
    lb.Size = UDim2.new(1, -12, 0, 20)
    lb.Position = UDim2.new(0, 8, 0, 4)
    lb.BackgroundTransparency = 1
    lb.Text = n .. ": " .. tostring(_D[k])
    lb.Font = Enum.Font.Gotham
    lb.TextSize = 12
    lb.TextColor3 = Color3.fromRGB(200, 200, 200)
    lb.TextXAlignment = Enum.TextXAlignment.Left
    lb.Parent = h
    local bar = Instance.new("Frame")
    bar.Size = UDim2.new(1, -16, 0, 8)
    bar.Position = UDim2.new(0, 8, 0, 30)
    bar.BackgroundColor3 = Color3.fromRGB(40, 40, 50)
    bar.BorderSizePixel = 0
    bar.Parent = h
    Instance.new("UICorner", bar).CornerRadius = UDim.new(1, 0)
    local fl = Instance.new("Frame")
    fl.Size = UDim2.new(math.clamp((_D[k] - mn) / (mx - mn), 0, 1), 0, 1, 0)
    fl.BackgroundColor3 = Color3.fromRGB(0, 200, 120)
    fl.BorderSizePixel = 0
    fl.Parent = bar
    Instance.new("UICorner", fl).CornerRadius = UDim.new(1, 0)
    local dg = false
    local function set(x)
        local r = math.clamp((x - bar.AbsolutePosition.X) / bar.AbsoluteSize.X, 0, 1)
        local v = mn + r * (mx - mn)
        if st then v = math.floor(v / st + 0.5) * st end
        _D[k] = v
        fl.Size = UDim2.new(r, 0, 1, 0)
        lb.Text = n .. ": " .. tostring(v)
    end
    bar.InputBegan:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 then dg = true set(i.Position.X) end
    end)
    _5.InputEnded:Connect(function(i)
        if i.UserInputType == Enum.UserInputType.MouseButton1 then dg = false end
    end)
    _5.InputChanged:Connect(function(i)
        if dg and i.UserInputType == Enum.UserInputType.MouseMovement then set(i.Position.X) end
    end)
end

local function btn(p, n, c, cb)
    local b = Instance.new("TextButton")
    b.LayoutOrder = no()
    b.Size = UDim2.new(1, -4, 0, 30)
    b.BackgroundColor3 = c
    b.BorderSizePixel = 0
    b.Text = n
    b.Font = Enum.Font.Gotham
    b.TextSize = 13
    b.TextColor3 = Color3.fromRGB(240, 240, 240)
    b.Parent = p
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 6)
    b.MouseButton1Click:Connect(cb)
end

ord = 0
sec(pc, "AIM")
tog(pc, "Aimbot", "Aimbot")
tog(pc, "Silent Aim", "SilentAim")
tog(pc, "No Recoil", "NoRecoil")
tog(pc, "Team Check", "TeamCheck")
tog(pc, "Visible Check", "VisibleCheck")
tog(pc, "Show FOV", "ShowFOV")
sld(pc, "FOV", "FOV", 40, 400, 5)
sld(pc, "Smooth", "Smooth", 0, 0.9, 0.05)

sec(pc, "ESP")
tog(pc, "ESP", "ESP")
tog(pc, "Box", "ESPBox")
tog(pc, "Name", "ESPName")
tog(pc, "Distance", "ESPDist")
tog(pc, "Hide Allies", "ESPTeamCheck")
tog(pc, "Show Ally", "ShowAlly")

ord = 0
sec(ps, "KEY")
local wb = nil
local kb = {}
local function rk()
    for id, b in next, kb do
        b.Text = "  " .. id .. "  [" .. tostring(_D.Keys[id]) .. "]"
        b.BackgroundColor3 = Color3.fromRGB(28, 28, 36)
    end
end
local function kr(id)
    local b = Instance.new("TextButton")
    b.LayoutOrder = no()
    b.Size = UDim2.new(1, -4, 0, 30)
    b.BackgroundColor3 = Color3.fromRGB(28, 28, 36)
    b.BorderSizePixel = 0
    b.Text = "  " .. id .. "  [" .. tostring(_D.Keys[id]) .. "]"
    b.Font = Enum.Font.Gotham
    b.TextSize = 12
    b.TextColor3 = Color3.fromRGB(220, 220, 220)
    b.TextXAlignment = Enum.TextXAlignment.Left
    b.Parent = ps
    Instance.new("UICorner", b).CornerRadius = UDim.new(0, 6)
    kb[id] = b
    b.MouseButton1Click:Connect(function()
        wb = id
        b.Text = "  ..."
        b.BackgroundColor3 = Color3.fromRGB(60, 45, 20)
    end)
end
kr("Aim")
kr("NoRecoil")
kr("Menu")

sec(ps, "CFG")
tog(ps, "AutoLoad", "AutoLoad")
tog(ps, "AutoExecute", "AutoExecute")
btn(ps, "Save Src", Color3.fromRGB(40, 45, 70), function()
    local s
    if getclipboard then pcall(function() s = getclipboard() end) end
    if s and #s > 80 and writefile then
        pcall(function() writefile(_F, s) end)
        _K("AE", "src")
        if _D.AutoExecute then _O() end
    else
        _K("AE", "copy")
    end
end)
btn(ps, "Write AE", Color3.fromRGB(30, 60, 50), function()
    _D.AutoExecute = true
    _O()
    _Q()
end)
btn(ps, "Save", Color3.fromRGB(20, 70, 40), _Q)
btn(ps, "Load", Color3.fromRGB(30, 50, 80), function()
    if _R(false) then rk() end
end)
btn(ps, "Reset", Color3.fromRGB(70, 40, 30), function()
    for k, v in next, _H(_I) do _D[k] = v end
    rk()
    _K("C", "R")
end)

ord = 0
sec(psk, "SKIN CHANGER")
local skinInfo = Instance.new("TextLabel")
skinInfo.LayoutOrder = no()
skinInfo.Size = UDim2.new(1, -4, 0, 40)
skinInfo.BackgroundColor3 = Color3.fromRGB(28, 28, 36)
skinInfo.BorderSizePixel = 0
skinInfo.Text = "  Fearless Contract skins\n  Select weapon then skin"
skinInfo.Font = Enum.Font.Gotham
skinInfo.TextSize = 11
skinInfo.TextColor3 = Color3.fromRGB(180, 180, 180)
skinInfo.TextXAlignment = Enum.TextXAlignment.Left
skinInfo.Parent = psk
Instance.new("UICorner", skinInfo).CornerRadius = UDim.new(0, 6)

local weaponRow = Instance.new("Frame")
weaponRow.LayoutOrder = no()
weaponRow.Size = UDim2.new(1, -4, 0, 220)
weaponRow.BackgroundTransparency = 1
weaponRow.Parent = psk

local weaponList = Instance.new("ScrollingFrame")
weaponList.Size = UDim2.new(0.35, -4, 1, 0)
weaponList.BackgroundTransparency = 1
weaponList.ScrollBarThickness = 3
weaponList.AutomaticCanvasSize = Enum.AutomaticSize.Y
weaponList.Parent = weaponRow
local wLay = Instance.new("UIListLayout")
wLay.Padding = UDim.new(0, 4)
wLay.Parent = weaponList

local skinList = Instance.new("ScrollingFrame")
skinList.Size = UDim2.new(0.65, -4, 1, 0)
skinList.Position = UDim2.new(0.35, 4, 0, 0)
skinList.BackgroundTransparency = 1
skinList.ScrollBarThickness = 3
skinList.AutomaticCanvasSize = Enum.AutomaticSize.Y
skinList.Parent = weaponRow
local sLay = Instance.new("UIGridLayout")
sLay.CellPadding = UDim2.fromOffset(4, 4)
sLay.CellSize = UDim2.fromOffset(100, 80)
sLay.Parent = skinList

local function paintSkins(weapon)
    for _, c in ipairs(skinList:GetChildren()) do
        if c:IsA("GuiObject") then c:Destroy() end
    end
    if not weapon then return end
    local sel = getgenv().FC_SkinSelected or {}
    for i, skin in ipairs(weapon.skins) do
        local card = Instance.new("TextButton")
        card.Size = UDim2.fromOffset(100, 80)
        card.BackgroundColor3 = (sel[weapon.id] == skin.id) and Color3.fromRGB(200, 50, 60) or Color3.fromRGB(40, 40, 50)
        card.BorderSizePixel = 0
        card.Text = ""
        card.Parent = skinList
        Instance.new("UICorner", card).CornerRadius = UDim.new(0, 4)
        local img = Instance.new("ImageLabel")
        img.BackgroundTransparency = 1
        img.Image = skin.image or ""
        img.Size = UDim2.new(1, -8, 0.7, 0)
        img.Position = UDim2.new(0, 4, 0, 2)
        img.ScaleType = Enum.ScaleType.Fit
        img.Parent = card
        local lab = Instance.new("TextLabel")
        lab.BackgroundTransparency = 1
        lab.Size = UDim2.new(1, -4, 0.3, 0)
        lab.Position = UDim2.new(0, 2, 0.7, 0)
        lab.Text = skin.name
        lab.Font = Enum.Font.Gotham
        lab.TextSize = 10
        lab.TextColor3 = Color3.fromRGB(230, 230, 230)
        lab.TextTruncate = Enum.TextTruncate.AtEnd
        lab.Parent = card
        card.MouseButton1Click:Connect(function()
            if getgenv().FC_SkinSelected then
                getgenv().FC_SkinSelected[weapon.id] = skin.id
                if getgenv().FC_SkinRefresh then getgenv().FC_SkinRefresh() end
                paintSkins(weapon)
            end
        end)
    end
end

task.delay(2, function()
    if getgenv().FC_SkinWeapons then
        for _, weapon in ipairs(getgenv().FC_SkinWeapons) do
            local b = Instance.new("TextButton")
            b.Size = UDim2.new(1, -4, 0, 26)
            b.BackgroundColor3 = Color3.fromRGB(40, 40, 50)
            b.BorderSizePixel = 0
            b.Text = weapon.label
            b.Font = Enum.Font.Gotham
            b.TextSize = 12
            b.TextColor3 = Color3.fromRGB(220, 220, 220)
            b.Parent = weaponList
            Instance.new("UICorner", b).CornerRadius = UDim.new(0, 4)
            b.MouseButton1Click:Connect(function()
                paintSkins(weapon)
            end)
        end
        if getgenv().FC_SkinWeapons[1] then
            paintSkins(getgenv().FC_SkinWeapons[1])
        end
    end
end)

_5.InputBegan:Connect(function(i, g)
    if i.UserInputType ~= Enum.UserInputType.Keyboard then return end
    if wb then
        _D.Keys[wb] = i.KeyCode.Name
        wb = nil
        rk()
        return
    end
    if g then return end
    if i.KeyCode == _M(_D.Keys.Menu) then sg.Enabled = not sg.Enabled end
    if i.KeyCode == _M(_D.Keys.NoRecoil) then
        _D.NoRecoil = not _D.NoRecoil
        if _D.NoRecoil then enableNoRecoil() end
        _K("NR", _D.NoRecoil and "1" or "0")
    end
end)

local dg, ds, sp
top.InputBegan:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 then
        dg = true
        ds = i.Position
        sp = main.Position
    end
end)
top.InputEnded:Connect(function(i)
    if i.UserInputType == Enum.UserInputType.MouseButton1 then dg = false end
end)
_5.InputChanged:Connect(function(i)
    if dg and i.UserInputType == Enum.UserInputType.MouseMovement then
        local d = i.Position - ds
        main.Position = UDim2.new(sp.X.Scale, sp.X.Offset + d.X, sp.Y.Scale, sp.Y.Offset + d.Y)
    end
end)

_K("FC", "OK")
print("[FC] full hub ready")
