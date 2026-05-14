import { useEffect, useRef, useState } from "react";
import { Camera, Edit, Save, Lock, Mail, Eye, EyeOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Header } from "@/components/Header";
import { Footer } from "@/components/Footer";
import { useAuth } from "@/lib/auth";
import { userAPI } from "@/lib/api";
export default function EditProfile() {
  const [isEditing, setIsEditing] = useState(true);
  const { user, refreshUser } = useAuth();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [profile, setProfile] = useState({
    name: "",
    email: "",
    phone: "",
    location: "",
    bio: "",
    avatar: "",
  });

  const [password, setPassword] = useState({
    current: "",
    next: "",
    confirm: "",
  });
  const [show, setShow] = useState({
    current: false,
    next: false,
    confirm: false,
  });

  useEffect(() => {
    const load = async () => {
      const resp = await userAPI.getProfile();
      if (resp.success && resp.user) {
        setProfile({
          name: resp.user.name || "",
          email: resp.user.email || "",
          phone: resp.user.phone || "",
          location: resp.user.location || "",
          bio: resp.user.bio || "",
          avatar: resp.user.profilePhoto ? `http://localhost:5000${resp.user.profilePhoto}` : "",
        });
      }
    };
    load();
  }, []);

  const saveProfile = async () => {
    const formData = new FormData();
    formData.append("name", profile.name);
    formData.append("email", profile.email);
    if (profile.phone) formData.append("phone", profile.phone);
    if (profile.location) formData.append("location", profile.location);
    if (profile.bio) formData.append("bio", profile.bio);
    const resp = await userAPI.updateProfile(formData);
    if (resp.success) {
      setIsEditing(false);
      await refreshUser({ silent: true });
      alert("Profile updated successfully");
    } else {
      alert(resp.message || "Failed to update profile");
    }
  };

  const changePassword = async () => {
    if (!password.current || !password.next || !password.confirm) {
      alert("Please fill in all password fields");
      return;
    }
    if (password.next.length < 8) {
      alert("New password must be at least 8 characters");
      return;
    }
    if (password.next !== password.confirm) {
      alert("Passwords do not match");
      return;
    }
    try {
      const resp = await userAPI.changePassword(password.current, password.next, password.confirm);
      if (resp.success) {
        alert("Password changed successfully");
        setPassword({ current: "", next: "", confirm: "" });
      } else {
        alert(resp.message || "Failed to change password");
      }
    } catch (err: any) {
      alert(err.message || "Failed to change password");
    }
  };

  const requestPasswordEmail = async () => {
    try {
      const resp = await userAPI.requestPasswordChange();
      if (resp.success) {
        alert("Password reset link sent to your email");
      } else {
        alert(resp.message || "Failed to send reset link");
      }
    } catch (err: any) {
      alert(err.message || "Failed to send reset link");
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <Header />
      <div className="luxury-container page-with-navbar pb-20">
        <div className="mx-auto max-w-2xl space-y-8">
        
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-muted-foreground">Profile</p>
          <h1 className="font-serif text-3xl font-normal tracking-tight">Your presence</h1>
        </div>
        {!isEditing && (
          <Button onClick={() => setIsEditing(true)} className="gap-2 rounded-full">
            <Edit className="h-4 w-4" /> Edit
          </Button>
        )}
      </div>

      {/* Profile Card */}
      <Card className="overflow-hidden rounded-2xl border-border/50 bg-card/90 shadow-[var(--shadow-xs)] backdrop-blur-sm">
        <CardContent className="p-6 space-y-6">
          <div className="flex items-center gap-6">
            <Avatar className="w-24 h-24">
              <AvatarImage src={profile.avatar} />
              <AvatarFallback className="bg-primary text-white text-2xl">
                {profile.name.split(" ").map(n => n[0]).join("")}
              </AvatarFallback>
            </Avatar>
            <div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={async (e) => {
                  const file = e.target.files?.[0];
                  if (!file) return;
                  const formData = new FormData();
                  formData.append("profilePhoto", file);
                  formData.append("name", profile.name);
                  formData.append("email", profile.email);
                  if (profile.phone) formData.append("phone", profile.phone);
                  if (profile.location) formData.append("location", profile.location);
                  if (profile.bio) formData.append("bio", profile.bio);
                  const resp = await userAPI.updateProfile(formData);
                  if (resp.success) {
                    await refreshUser({ silent: true });
                    setProfile((p) => ({
                      ...p,
                      avatar: resp.user?.profilePhoto ? `http://localhost:5000${resp.user.profilePhoto}` : p.avatar,
                    }));
                    alert("Profile photo updated successfully");
                  } else {
                    alert(resp.message || "Failed to update photo");
                  }
                }}
              />
              <Button
                variant="outline"
                size="sm"
                disabled={!isEditing}
                className="gap-2"
                onClick={() => fileInputRef.current?.click()}
              >
                <Camera className="h-4 w-4" /> Change Photo
              </Button>
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-2">
              <Label>Full Name</Label>
              <Input value={profile.name} disabled={!isEditing}
                onChange={e => setProfile({ ...profile, name: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Email</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-3 h-4 w-4 text-muted-foreground" />
                <Input className="pl-10" type="email" value={profile.email} disabled={!isEditing}
                  onChange={e => setProfile({ ...profile, email: e.target.value })}
                />
              </div>
            </div>

            <div className="space-y-2">
              <Label>Phone</Label>
              <Input value={profile.phone} disabled={!isEditing}
                onChange={e => setProfile({ ...profile, phone: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Location</Label>
              <Input value={profile.location} disabled={!isEditing}
                onChange={e => setProfile({ ...profile, location: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label>Bio</Label>
              <textarea
                disabled={!isEditing}
                value={profile.bio}
                onChange={e => setProfile({ ...profile, bio: e.target.value })}
                className="min-h-[100px] w-full resize-none rounded-xl border border-border/55 bg-background/80 px-3 py-2 text-sm transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[hsl(var(--brand-gold)/0.35)] disabled:cursor-not-allowed disabled:opacity-50"
              />
            </div>
          </div>

          {isEditing && (
            <div className="flex gap-3">
              <Button onClick={saveProfile} className="gap-2 bg-primary text-primary-foreground">
                <Save className="h-4 w-4" /> Save Changes
              </Button>
              <Button variant="outline" onClick={() => setIsEditing(false)}>Cancel</Button>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Change Password */}
      <Card className="rounded-2xl border-border/50 bg-card/90 shadow-[var(--shadow-xs)] backdrop-blur-sm">
         <CardHeader>
           <CardTitle className="flex items-center gap-2">
             <Lock className="h-5 w-5" /> Change Password
           </CardTitle>
         </CardHeader>
         <CardContent className="space-y-4">
           <div className="relative">
             <Input
               type={show.current ? "text" : "password"}
               placeholder="Current password"
               value={password.current}
               onChange={e => setPassword({ ...password, current: e.target.value })}
             />
             <button
               type="button"
               className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
               onClick={() => setShow(s => ({ ...s, current: !s.current }))}
             >
               {show.current ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
             </button>
           </div>
           <div className="relative">
             <Input
               type={show.next ? "text" : "password"}
               placeholder="New password"
               value={password.next}
               onChange={e => setPassword({ ...password, next: e.target.value })}
             />
             <button
               type="button"
               className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
               onClick={() => setShow(s => ({ ...s, next: !s.next }))}
             >
               {show.next ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
             </button>
           </div>
           <div className="relative">
             <Input
               type={show.confirm ? "text" : "password"}
               placeholder="Confirm new password"
               value={password.confirm}
               onChange={e => setPassword({ ...password, confirm: e.target.value })}
             />
             <button
               type="button"
               className="absolute right-3 top-3 text-muted-foreground hover:text-foreground"
               onClick={() => setShow(s => ({ ...s, confirm: !s.confirm }))}
             >
               {show.confirm ? <EyeOff className="h-5 w-5" /> : <Eye className="h-5 w-5" />}
             </button>
           </div>
           <div className="flex gap-3">
             <Button onClick={changePassword} className="gap-2">
               <Lock className="h-4 w-4" /> Change Password
             </Button>
             <Button variant="outline" onClick={requestPasswordEmail} className="gap-2">
               <Lock className="h-4 w-4" /> Send Reset Link via Email
             </Button>
           </div>
         </CardContent>
      </Card>
        </div>
      </div>
      <Footer />
    </div>
  );
}
